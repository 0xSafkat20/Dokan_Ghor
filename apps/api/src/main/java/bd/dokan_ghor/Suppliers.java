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

record Profile(@NotBlank @Size(max=120) String name,@NotNull @Size(max=32) String phone,
               @NotNull @Size(max=240) String address,Long revision){}
record Entry(@NotNull UUID id,@NotBlank @Size(max=120) String supplier,
             @NotBlank @Size(max=120) String reference,@Positive @Max(99999999999L) Long amount,
             @Positive Long code){}
record Reason(@NotBlank @Size(max=200) String reason){}

@RestController
@RequestMapping("/api/v1/receipts/suppliers")
class Suppliers {
    private final JdbcTemplate db;
    Suppliers(JdbcTemplate db){this.db=db;}

    @GetMapping
    List<Map<String,Object>> list(){
        return db.queryForList("""
            WITH purchases AS (SELECT supplier,sum(qty*cost) AS purchased FROM receipts GROUP BY supplier),
            credits AS (SELECT supplier,sum(amount) FILTER(WHERE token IS NULL) AS paid,
                sum(amount) FILTER(WHERE token IS NOT NULL) AS returned FROM supplier_entries GROUP BY supplier)
            SELECT s.*,coalesce(p.purchased,0)::text AS purchased,coalesce(c.paid,0)::text AS paid,
                coalesce(c.returned,0)::text AS returned
            FROM suppliers s LEFT JOIN purchases p ON s.name=p.supplier
            LEFT JOIN credits c ON s.name=c.supplier ORDER BY s.name
            """);
    }

    @PostMapping
    Map<String,Boolean> save(@Valid @RequestBody Profile p){
        int n=p.revision()==null ?
            db.update("INSERT INTO suppliers(name,phone,address) VALUES(?,?,?) ON CONFLICT DO NOTHING",
                p.name().strip(),p.phone().strip(),p.address().strip()) :
            db.update("UPDATE suppliers SET phone=?,address=?,revision=revision+1 WHERE name=? AND revision=?",
                p.phone().strip(),p.address().strip(),p.name(),p.revision());
        if(n!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("saved",true);
    }

    @GetMapping("/entries")
    List<Map<String,Object>> entries(@RequestParam String supplier){
        return db.queryForList("""
            SELECT e.id,e.reference,e.amount,e.actor,e.posted,u.code FROM supplier_entries e
            LEFT JOIN units u ON u.token=e.token WHERE e.supplier=? ORDER BY posted DESC
            """,supplier);
    }

    @PostMapping("/entries")
    @Transactional
    public Map<String,UUID> post(@Valid @RequestBody Entry e,Principal actor){
        if((e.code()==null)==(e.amount()==null))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var conflict=new ResponseStatusException(HttpStatus.CONFLICT);
        if(db.queryForList("SELECT name FROM suppliers WHERE name=? FOR UPDATE",e.supplier()).isEmpty())throw conflict;
        var prior=db.queryForList("""
            SELECT e.supplier,e.reference,e.actor,e.amount,u.code FROM supplier_entries e
            LEFT JOIN units u ON e.token=u.token WHERE e.id=?
            """,e.id());
        if(!prior.isEmpty()){
            var p=prior.getFirst();
            if(!p.get("supplier").equals(e.supplier())||!p.get("reference").equals(e.reference().strip())
                ||!p.get("actor").equals(actor.getName())||!Objects.equals(p.get("code"),e.code())
                ||(e.code()==null&&!p.get("amount").equals(e.amount())))throw conflict;
            return Map.of("id",e.id());
        }
        Object token=null,amount=e.amount();
        if(e.code()!=null){
            var units=db.queryForList("""
                SELECT u.token,r.cost FROM units u JOIN receipts r ON u.receipt_id=r.id
                WHERE u.code=? AND r.supplier=? AND u.status='AVAILABLE' AND u.reserved_for IS NULL FOR UPDATE OF u
                """,e.code(),e.supplier());
            if(units.size()!=1)throw conflict;
            token=units.getFirst().get("token");
            amount=units.getFirst().get("cost");
        }
        if(db.update("""
            INSERT INTO supplier_entries(id,supplier,reference,amount,token,actor)
            VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING
            """,e.id(),e.supplier(),e.reference().strip(),amount,token,actor.getName())!=1)throw conflict;
        if(token!=null){
            db.update("UPDATE units SET status='SUPPLIER_RETURN' WHERE token=?",token);
            db.update("INSERT INTO movements(unit_token,supplier_entry,delta) VALUES(?,?,-1)",token,e.id());
        }
        return Map.of("id",e.id());
    }
}
