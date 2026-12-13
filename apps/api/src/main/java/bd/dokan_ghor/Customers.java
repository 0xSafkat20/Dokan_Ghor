package bd.dokan_ghor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record CustomerInput(@NotBlank @Size(max=100) String name,@NotBlank @Size(max=32) String phone, @Size(max=300) String address, @Email @Size(max=160) String email) {}
record Lookup(@NotBlank @Size(max=32) String phone) {}

@RestController
@RequestMapping("/api/v1/customers")
class Customers {
    private final JdbcTemplate db;
    Customers(JdbcTemplate db){this.db=db;}

    static String normalize(String raw){
        StringBuilder result=new StringBuilder();
        for(char c:raw.toCharArray()){
            if(c>='০' && c<='৯') result.append(c-'০');
            else if(" ()-".indexOf(c)<0) result.append(c);
        }
        String number=result.toString();
        if(number.matches("01[3-9][0-9]{8}"))number="+88"+number;
        if(number.matches("8801[3-9][0-9]{8}"))number="+"+number;
        if(!number.matches("[+]8801[3-9][0-9]{8}"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return number;
    }

    @PostMapping("/lookup")
    List<Map<String,Object>> find(@Valid @RequestBody Lookup query){
        return db.queryForList("""
            SELECT id,name,right(phone,4) AS ending
            FROM customers WHERE phone=? ORDER BY name
            """,normalize(query.phone()));
    }

    @PostMapping
    Map<String,Object> create(@Valid @RequestBody CustomerInput data, Principal actor){
        var rows=db.queryForList("""
            INSERT INTO customers(id,name,phone,created_by,address,email) VALUES(?,?,?,?,?,?)
            ON CONFLICT DO NOTHING RETURNING id,name,right(phone,4) AS ending
            """,UUID.randomUUID(),data.name().strip(),normalize(data.phone()),actor.getName(),Objects.requireNonNullElse(data.address(),"").strip(),Objects.requireNonNullElse(data.email(),"").strip());
        if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.CONFLICT);
        return rows.getFirst();
    }

    @GetMapping("/{id}/sales")
    List<Map<String,Object>> sales(@PathVariable UUID id){
        return db.queryForList("""
            SELECT s.number,s.sold_at,s.total,COALESCE(sum(i.price) FILTER(WHERE i.refund_id IS NOT NULL),0) AS refunded,
                string_agg(i.name || ' #' || i.code, ', ' ORDER BY i.code) AS products
            FROM cash_sales s JOIN sale_items i ON i.sale_id=s.id
            WHERE s.customer_id=? GROUP BY s.id ORDER BY s.sold_at DESC LIMIT 30
            """,id);
    }
}
