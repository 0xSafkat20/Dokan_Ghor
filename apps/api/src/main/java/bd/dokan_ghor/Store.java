package bd.dokan_ghor;

import java.util.*;
import java.security.Principal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record OnlineLine(@NotBlank String sku,@Min(1) @Max(100) int qty,@Positive long price){}
record OnlineOrder(@NotNull UUID id,@NotBlank @Size(max=100) String buyer,@NotBlank @Size(max=32) String phone,
 @NotBlank @Size(max=300) String address,@NotEmpty @Size(max=100) List<@Valid @NotNull OnlineLine> lines){}
record Decision(@NotBlank String action,@Size(max=100) List<@Positive @NotNull Long> codes,
 @PositiveOrZero @Max(99999999999L) Long delivery){}

@RestController
@RequestMapping("/api/v1")
class Store {
    private final JdbcTemplate db;
    private final Checkout checkout;
    Store(JdbcTemplate db,Checkout checkout){this.db=db;this.checkout=checkout;}
    private static ResponseStatusException conflict(){return new ResponseStatusException(HttpStatus.CONFLICT);}

    @GetMapping("/store")
    Map<String,Object> catalog(CsrfToken csrf){
        return Map.of("csrf",csrf.getToken(),"products",db.queryForList("""
            SELECT v.sku,v.name,v.category,v.garment_size AS size,v.colour,v.photo IS NOT NULL AS photographed,v.price,count(*) AS qty FROM variants v
            JOIN receipts r ON v.sku=r.sku JOIN units u ON r.id=u.receipt_id
            WHERE v.published AND u.status='AVAILABLE' AND u.reserved_for IS NULL GROUP BY v.sku ORDER BY v.name
            """));
    }

    @PostMapping("/team/listing/{sku}")
    Map<String,Boolean> listing(@PathVariable String sku,@RequestParam boolean publish){
        if(db.update("UPDATE variants SET published=? WHERE sku=?",publish,sku)!=1)throw conflict();
        return Map.of("published",publish);
    }

    @PostMapping("/store")
    @Transactional
    public Map<String,UUID> request(@Valid @RequestBody OnlineOrder order){
        if(order.lines().stream().mapToInt(OnlineLine::qty).sum()>100)throw conflict();
        if(db.update("""
            INSERT INTO web_orders(id,buyer,phone,address) VALUES(?,?,?,?) ON CONFLICT DO NOTHING
            """,order.id(),order.buyer().strip(),Customers.normalize(order.phone()),order.address().strip())==0)
            throw conflict();
        for(var line:order.lines()){
            if(db.update("""
                INSERT INTO web_lines(order_id,sku,qty,price)
                SELECT ?,v.sku,?,v.price FROM variants v WHERE v.sku=? AND v.published AND v.price=?
                  AND (SELECT count(*) FROM units u JOIN receipts r ON u.receipt_id=r.id
                       WHERE r.sku=v.sku AND u.status='AVAILABLE' AND u.reserved_for IS NULL)>=?
                ON CONFLICT DO NOTHING
                """,order.id(),line.qty(),line.sku(),line.price(),line.qty())!=1)throw conflict();
        }
        return Map.of("id",order.id());
    }

    @GetMapping("/orders")
    List<Map<String,Object>> orders(Principal actor,jakarta.servlet.http.HttpServletRequest request){
        return db.queryForList("""
            SELECT o.id,o.state,o.placed_at,o.assigned,o.buyer,
              (SELECT string_agg(code::text, ', ' ORDER BY code) FROM units WHERE reserved_for=o.id) AS held,
              CASE WHEN ? OR assigned=? THEN phone END AS phone,
              CASE WHEN ? OR assigned=? THEN address END AS address,
              string_agg(l.sku || CASE WHEN v.garment_size='' THEN '' ELSE ' (' || v.garment_size || ')' END || ' x ' || l.qty, ', ' ORDER BY l.sku) AS items,sum(l.price*l.qty) AS total
            FROM web_orders o JOIN web_lines l ON o.id=l.order_id JOIN variants v ON v.sku=l.sku
            WHERE state IN ('NEW','CONFIRMED') AND (? OR assigned IS NULL OR assigned=?)
            GROUP BY o.id ORDER BY placed_at
            """,request.isUserInRole("ADMIN"),actor.getName(),request.isUserInRole("ADMIN"),actor.getName(),
                request.isUserInRole("ADMIN"),actor.getName());
    }

    @PostMapping("/orders/{id}")
    @Transactional
    public Map<String,Object> process(@PathVariable UUID id,@Valid @RequestBody Decision decision,Principal actor,
                                      jakarta.servlet.http.HttpServletRequest request){
        var rows=db.queryForList("SELECT * FROM web_orders WHERE id=? FOR UPDATE",id);
        if(rows.isEmpty())throw conflict();
        var o=rows.getFirst();
        String user=actor.getName(),action=decision.action();
        boolean assigned=user.equals(o.get("assigned")),admin=request.isUserInRole("ADMIN");
        if(!Set.of("NEW","CONFIRMED").contains(o.get("state")))throw conflict();
        Map<String,Object> result=Map.of("state",action);
        UUID sale=null;
        if(action.equals("RELEASE")){
            if(!admin||!"CONFIRMED".equals(o.get("state")))throw conflict();
            db.update("UPDATE units SET reserved_for=NULL WHERE reserved_for=?",id);
            db.update("UPDATE web_orders SET state='NEW',assigned=NULL WHERE id=?",id);
            db.update("INSERT INTO web_events(order_id,actor,action) VALUES(?,?,?)",id,user,action);
            return Map.of("state","NEW");
        }
        if(action.equals("CONFIRMED")){
            if(!"NEW".equals(o.get("state")) ||
               !Boolean.TRUE.equals(db.queryForObject("SELECT reserve_web_units(?)",Boolean.class,id)))throw conflict();
        }else if(action.equals("CANCELLED")){
            if(!admin&&!assigned)throw conflict();
            db.update("UPDATE units SET reserved_for=NULL WHERE reserved_for=?",id);
        }else if(action.equals("PAID")){
            if(!assigned||!"CONFIRMED".equals(o.get("state"))||decision.codes()==null)throw conflict();
            var items=new ArrayList<CartItem>();
            var quotes=new HashMap<UUID,Long>();
            var held=db.queryForList("""
                SELECT u.token,u.code,v.revision,l.price FROM units u
                JOIN receipts r ON r.id=u.receipt_id JOIN variants v ON v.sku=r.sku
                JOIN web_lines l ON l.order_id=u.reserved_for AND l.sku=r.sku
                WHERE u.reserved_for=? ORDER BY u.code FOR UPDATE OF u
                """,id);
            var codes=decision.codes().stream().sorted().toList();
            if(held.isEmpty() || !codes.equals(held.stream().map(row->row.get("code")).toList()))throw conflict();
            long delivery=Objects.requireNonNullElse(decision.delivery(),0L);
            long total=delivery;
            for(var row:held){
                UUID token=(UUID)row.get("token");
                long price=(Long)row.get("price");
                items.add(new CartItem(token,(Long)row.get("revision")));
                quotes.put(token,price);
                total+=price;
            }
            if(total>99999999999L)throw conflict();
            db.update("UPDATE units SET reserved_for=NULL WHERE reserved_for=?",id);
            db.update("""
                INSERT INTO customers(id,name,phone,created_by,address) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING
                """,UUID.randomUUID(),o.get("buyer"),o.get("phone"),user,o.get("address"));
            UUID buyer=db.queryForObject("SELECT id FROM customers WHERE phone=? AND lower(name)=lower(?)",
                UUID.class,o.get("phone"),o.get("buyer"));
            sale=UUID.randomUUID();
            result=checkout.settle(new CashOrder(sale,items,total,buyer,"Website",delivery,""),actor,quotes);
        }else throw conflict();
        db.update("UPDATE web_orders SET state=?,assigned=coalesce(assigned,?),sale_id=? WHERE id=?",action,user,sale,id);
        db.update("INSERT INTO web_events(order_id,actor,action) VALUES(?,?,?)",id,user,action);
        return result;
    }
}
