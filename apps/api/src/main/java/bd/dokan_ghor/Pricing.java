package bd.dokan_ghor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Change(@NotNull @PositiveOrZero Long revision,
              @NotNull @Min(1) @Max(99999999999L) Long price,
              @NotBlank @Size(max=200) String reason) {}
record PrintRequest(@NotNull @PositiveOrZero Long revision,
                    @NotEmpty @Size(max=500) List<@NotNull UUID> tokens,
                    @NotBlank @Size(max=200) String reason) {}

@RestController
@RequestMapping("/api/v1")
class Pricing {
    private final JdbcTemplate db;
    Pricing(JdbcTemplate db) { this.db=db; }

    private long lock(String sku,long revision) {
        var prices=db.queryForList(
            "SELECT price FROM variants WHERE sku=? AND revision=? FOR UPDATE",
            Long.class,sku,revision);
        if (prices.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return prices.getFirst();
    }

    @PatchMapping("/prices/{sku}")
    @Transactional
    public Map<String,Long> update(@PathVariable String sku,@Valid @RequestBody Change data,Principal user) {
        long previous=lock(sku,data.revision());
        if (previous==data.price()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("UPDATE variants SET price=?, revision=revision+1 WHERE sku=?",data.price(),sku);
        db.update("""
            INSERT INTO price_history(sku,revision,old_price,new_price,actor,reason)
            VALUES(?,?,?,?,?,?)
            """,sku,data.revision()+1,previous,data.price(),user.getName(),data.reason().strip());
        return Map.of("revision",data.revision()+1);
    }

    @GetMapping("/prices/{sku}")
    List<Map<String,Object>> history(@PathVariable String sku) {
        return db.queryForList("SELECT * FROM price_history WHERE sku=? ORDER BY revision DESC",sku);
    }

    @PostMapping("/print-jobs/{sku}")
    @Transactional
    public Map<String,UUID> prepare(@PathVariable String sku,@Valid @RequestBody PrintRequest data,Principal user) {
        long price=lock(sku,data.revision());
        UUID job=UUID.randomUUID();
        if(new HashSet<>(data.tokens()).size()!=data.tokens().size())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO print_jobs(id,sku,revision,price,actor,reason) VALUES(?,?,?,?,?,?)",
            job,sku,data.revision(),price,user.getName(),data.reason().strip());
        // Only log requests for available units that belong to this SKU.
        String params=String.join(",",Collections.nCopies(data.tokens().size(),"?"));
        List<Object> args=new ArrayList<>();
        args.add(data.revision());
        args.add(sku);
        args.addAll(data.tokens());
        args.add(job);
        int count=db.update("""
            WITH marked AS (
                UPDATE units u SET last_print_revision=?
                FROM receipts r WHERE u.receipt_id=r.id AND u.status='AVAILABLE' AND u.reserved_for IS NULL
                  AND r.sku=? AND u.token IN (%s)
                RETURNING u.token
            )
            INSERT INTO print_items(job_id,token) SELECT ?,token FROM marked
            """.formatted(params),args.toArray());
        if(count!=data.tokens().size()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("id",job);
    }
}
