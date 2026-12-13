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
record Decision(@NotBlank String action,@Size(max=100) List<@Positive @NotNull Long> codes){}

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
            SELECT v.sku,v.name,v.category,v.price,count(*) AS qty FROM variants v
            JOIN receipts r ON v.sku=r.sku JOIN units u ON r.id=u.receipt_id
            WHERE v.published AND u.status='AVAILABLE' GROUP BY v.sku ORDER BY v.name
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
                       WHERE r.sku=v.sku AND u.status='AVAILABLE')>=?
                ON CONFLICT DO NOTHING
                """,order.id(),line.qty(),line.sku(),line.price(),line.qty())!=1)throw conflict();
        }
        return Map.of("id",order.id());
    }

    @GetMapping("/orders")
    List<Map<String,Object>> orders(Principal actor,jakarta.servlet.http.HttpServletRequest request){
        return db.queryForList("""
            SELECT o.id,o.state,o.placed_at,o.assigned,o.buyer,
              CASE WHEN ? OR assigned=? THEN phone END AS phone,
              CASE WHEN ? OR assigned=? THEN address END AS address,
              string_agg(l.sku || ' x ' || l.qty, ', ' ORDER BY l.sku) AS items,sum(l.price*l.qty) AS total
            FROM web_orders o JOIN web_lines l ON o.id=l.order_id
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
            db.update("UPDATE web_orders SET state='NEW',assigned=NULL WHERE id=?",id);
            db.update("INSERT INTO web_events(order_id,actor,action) VALUES(?,?,?)",id,user,action);
            return Map.of("state","NEW");
        }
        if(action.equals("CONFIRMED")){
            if(!"NEW".equals(o.get("state")))throw conflict();
        }else if(action.equals("CANCELLED")){
            if(!admin&&!assigned)throw conflict();
        }else if(action.equals("PAID")){
            if(!assigned||!"CONFIRMED".equals(o.get("state"))||decision.codes()==null)throw conflict();
            var items=new ArrayList<CartItem>();
            Map<String,Integer> wanted=new HashMap<>();
            long total=0;
            for(var row:db.queryForList("SELECT * FROM web_lines WHERE order_id=?",id)){
                int qty=(Integer)row.get("qty");
                wanted.put(row.get("sku")+"@"+row.get("price"),qty);
                total+=(long)row.get("price")*qty;
            }
            for(Long code:decision.codes()){
                var units=db.queryForList("""
                    SELECT u.token,v.sku,v.price,v.revision FROM units u JOIN receipts r ON u.receipt_id=r.id
                    JOIN variants v ON v.sku=r.sku WHERE u.code=? AND u.status='AVAILABLE'
                    """,code);
                if(units.isEmpty())throw conflict();
                var u=units.getFirst();
                String key=u.get("sku")+"@"+u.get("price");
                if(wanted.merge(key,-1,Integer::sum)<0)throw conflict();
                items.add(new CartItem((UUID)u.get("token"),(Long)u.get("revision")));
            }
            if(wanted.values().stream().anyMatch(n->n!=0)||total>99999999999L)throw conflict();
            db.update("""
                INSERT INTO customers(id,name,phone,created_by,address) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING
                """,UUID.randomUUID(),o.get("buyer"),o.get("phone"),user,o.get("address"));
            UUID buyer=db.queryForObject("SELECT id FROM customers WHERE phone=? AND lower(name)=lower(?)",
                UUID.class,o.get("phone"),o.get("buyer"));
            sale=UUID.randomUUID();
            result=checkout.pay(new CashOrder(sale,items,total,buyer),actor);
            db.update("UPDATE cash_sales SET source='Website' WHERE id=?",sale);
        }else throw conflict();
        db.update("UPDATE web_orders SET state=?,assigned=coalesce(assigned,?),sale_id=? WHERE id=?",action,user,sale,id);
        db.update("INSERT INTO web_events(order_id,actor,action) VALUES(?,?,?)",id,user,action);
        return result;
    }
}
