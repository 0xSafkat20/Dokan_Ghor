package bd.dokan_ghor;

import java.security.Principal;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record CartItem(@NotNull UUID token, @NotNull @PositiveOrZero Long revision) {}
record CashOrder(@NotNull UUID id, @NotEmpty @Size(max=100) List<@Valid @NotNull CartItem> items,
                 @NotNull @Positive @Max(99999999999L) Long tendered, UUID customerId,
                 @Pattern(regexp="Shop|Facebook|Instagram|WhatsApp|Phone|Other") String source,
                 @PositiveOrZero @Max(99999999999L) Long delivery,@Size(max=300) String notes) {
    CashOrder(UUID id,List<CartItem> items,Long tendered,UUID customerId){
        this(id,items,tendered,customerId,"Shop",0L,"");
    }
}
record Piece(UUID token,long code,String sku,String name,long price,long cost) {}

@RestController
@RequestMapping("/api/v1/sales")
class Checkout {
    private final JdbcTemplate db;
    Checkout(JdbcTemplate db){this.db=db;}

    private Map<String,Object> receipt(UUID id){
        var result=db.queryForMap("""
            SELECT number,customer_name,cashier,sold_at,total,tendered,source,delivery,tendered-total-delivery AS change_due
            FROM cash_sales WHERE id=?
            """,id);
        result.put("items",db.queryForList(
            "SELECT code,sku,name,price FROM sale_items WHERE sale_id=? ORDER BY code",id));
        return result;
    }

    @GetMapping
    public List<Map<String,Object>> recent(Principal actor){
        return db.queryForList("""
            SELECT number,sold_at,total,tendered,source,delivery,tendered-total-delivery AS change_due
            FROM cash_sales WHERE cashier=? ORDER BY number DESC LIMIT 30
            """,actor.getName());
    }

    @PostMapping
    @Transactional
    public Map<String,Object> pay(@Valid @RequestBody CashOrder order, Principal actor){
        return settle(order,actor,Map.of());
    }

    // Website quotes come only from locked order lines, never from POS input.
    Map<String,Object> settle(CashOrder order, Principal actor, Map<UUID,Long> quotes){
        var items=order.items().stream().sorted(Comparator.comparing(CartItem::token)).toList();
        if(items.stream().map(CartItem::token).distinct().count()!=items.size())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String payload=order.tendered()+"|"+items+(order.customerId()==null?"":"|"+order.customerId());
        long delivery=order.delivery()==null?0:order.delivery();
        String source=Objects.requireNonNullElse(order.source(),"Shop");
        String notes=Objects.requireNonNullElse(order.notes(),"").strip();
        if(delivery!=0||!source.equals("Shop")||!notes.isEmpty())payload+="|"+source+"|"+delivery+"|"+notes;
        // Concurrent retries for the same request must see the committed receipt.
        db.queryForList("SELECT pg_advisory_xact_lock(?)",order.id().getLeastSignificantBits());
        var prior=db.queryForList("SELECT cashier,payload FROM cash_sales WHERE id=?",order.id());
        if(!prior.isEmpty()){
            var saved=prior.getFirst();
            if(!actor.getName().equals(saved.get("cashier")) || !payload.equals(saved.get("payload")))
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            return receipt(order.id());
        }

        Drawer.requireOpen(db);
        var pieces=new ArrayList<Piece>();
        long total=0;
        for(var item:items){
            var rows=db.query("""
                SELECT u.token,u.code,v.sku,v.name,v.price,r.cost
                FROM units u JOIN receipts r ON u.receipt_id=r.id JOIN variants v ON r.sku=v.sku
                WHERE u.token=? AND u.status='AVAILABLE' AND u.reserved_for IS NULL AND v.revision=?
                FOR UPDATE OF v,u
                """,(r,n)->new Piece(item.token(),r.getLong("code"),r.getString("sku"),
                    r.getString("name"),quotes.getOrDefault(item.token(),r.getLong("price")),r.getLong("cost")),item.token(),item.revision());
            if(rows.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT);
            pieces.add(rows.getFirst());
            total=Math.addExact(total,rows.getFirst().price());
        }
        if(order.tendered()<total+delivery)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String name=null;
        if(order.customerId()!=null){
            var names=db.queryForList("SELECT name FROM customers WHERE id=?",String.class,order.customerId());
            if(names.isEmpty())throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            name=names.getFirst();
        }
        db.update("INSERT INTO cash_sales(id,cashier,total,tendered,payload,customer_id,customer_name,source,delivery,notes) VALUES(?,?,?,?,?,?,?,?,?,?)",
            order.id(),actor.getName(),total,order.tendered(),payload,order.customerId(),name,source,delivery,notes);
        for(var p:pieces){
            db.update("INSERT INTO sale_items(sale_id,token,code,sku,name,price,cost) VALUES(?,?,?,?,?,?,?)",
                order.id(),p.token(),p.code(),p.sku(),p.name(),p.price(),p.cost());
            db.update("UPDATE units SET status='SOLD' WHERE token=?",p.token());
            db.update("INSERT INTO movements(unit_token,sale_id,delta) VALUES(?,?,-1)",p.token(),order.id());
        }
        return receipt(order.id());
    }
}
