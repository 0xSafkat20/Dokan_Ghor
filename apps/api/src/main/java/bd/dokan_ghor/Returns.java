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

record Refund(@NotNull UUID id, @Positive long receipt, @Positive long code,
              @NotNull @Pattern(regexp="AVAILABLE|DAMAGED") String disposition,
              @NotBlank @Size(max=200) String reason) {}
record CashCount(@NotNull UUID id, @NotNull @Min(0) @Max(99999999999L) Long opening,
                 @NotNull @Min(0) @Max(99999999999L) Long counted) {}

@RestController
@RequestMapping("/api/v1/returns")
class Returns {
    private final JdbcTemplate db;
    Returns(JdbcTemplate db){this.db=db;}

    @GetMapping("/receipt/{number}")
    List<Map<String,Object>> lines(@PathVariable long number){
        return db.queryForList("""
            SELECT i.code,i.name,i.price,i.disposition,i.returned_at,i.returned_by,i.reason,
                (SELECT b.number FROM exchanges e JOIN cash_sales b ON b.id=e.replacement WHERE e.refund_id=i.refund_id) AS replacement
            FROM sale_items i JOIN cash_sales s ON s.id=i.sale_id
            WHERE s.number=? ORDER BY i.code
            """,number);
    }

    @PostMapping
    @Transactional
    public Map<String,Object> refund(@Valid @RequestBody Refund r, Principal actor){
        db.queryForList("SELECT pg_advisory_xact_lock(?)",r.id().getLeastSignificantBits());
        var prior=db.queryForList("""
            SELECT s.number,i.code,i.price,i.returned_by,i.reason,i.disposition
            FROM sale_items i JOIN cash_sales s ON s.id=i.sale_id WHERE refund_id=?
            """,r.id());
        if(!prior.isEmpty()){
            var p=prior.getFirst();
            if(p.get("number").equals(r.receipt()) && p.get("code").equals(r.code())
               && p.get("returned_by").equals(actor.getName()) && p.get("reason").equals(r.reason().strip())
               && p.get("disposition").equals(r.disposition()))
                return Map.of("amount",p.get("price"),"replay",true);
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        Drawer.requireOpen(db);
        var rows=db.queryForList("""
            SELECT i.sale_id,i.token,i.price FROM sale_items i JOIN cash_sales s ON s.id=i.sale_id
            WHERE s.number=? AND i.code=? AND i.refund_id IS NULL FOR UPDATE OF i
            """,r.receipt(),r.code());
        if(rows.size()!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
        var line=rows.getFirst();
        Object token=line.get("token");
        if(db.update("UPDATE units SET status=? WHERE token=? AND status='SOLD'",r.disposition(),token)!=1)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        db.update("""
            UPDATE sale_items SET refund_id=?,returned_at=now(),returned_by=?,reason=?,disposition=?
            WHERE sale_id=? AND token=?
            """,r.id(),actor.getName(),r.reason().strip(),r.disposition(),line.get("sale_id"),token);
        db.update("INSERT INTO movements(unit_token,refund_id,delta,bucket) VALUES(?,?,1,?)",
            token,r.id(),r.disposition());
        return Map.of("amount",line.get("price"),"replay",false);
    }

    @GetMapping("/today")
    Map<String,Object> today(){
        var result=db.queryForMap("""
            WITH bounds AS (SELECT (now() AT TIME ZONE 'Asia/Dhaka')::date AS day_start),
            totals AS (
                SELECT day_start,
                COALESCE(sum(price) FILTER(WHERE (sold_at AT TIME ZONE 'Asia/Dhaka')::date=day_start),0) AS gross,
                COALESCE(sum(price) FILTER(WHERE (returned_at AT TIME ZONE 'Asia/Dhaka')::date=day_start),0) AS refunds,
                COALESCE(sum(cost) FILTER(WHERE (sold_at AT TIME ZONE 'Asia/Dhaka')::date=day_start),0)
                - COALESCE(sum(cost) FILTER(WHERE (returned_at AT TIME ZONE 'Asia/Dhaka')::date=day_start),0) AS net_cost
                FROM bounds LEFT JOIN (sale_items i JOIN cash_sales s ON s.id=i.sale_id)
                ON (sold_at AT TIME ZONE 'Asia/Dhaka')::date=day_start
                OR (returned_at AT TIME ZONE 'Asia/Dhaka')::date=day_start GROUP BY day_start
            )
            SELECT day_start,gross,refunds,gross-refunds+(SELECT coalesce(sum(delivery),0) FROM cash_sales WHERE (sold_at AT TIME ZONE 'Asia/Dhaka')::date=day_start) AS net,gross-refunds-net_cost AS gross_profit,
            (SELECT count(*) FROM units WHERE status='DAMAGED') AS damaged FROM totals
            """);
        var days=db.queryForList("""
            SELECT *,counted-opening-net AS variance FROM drawer_days ORDER BY day DESC LIMIT 14
            """);
        for(var row:days){
            if(row.get("closed_at")==null && !row.get("day").equals(result.get("day_start")))
                row.put("net",Drawer.netFor(db,((java.sql.Date)row.get("day")).toLocalDate()));
        }
        result.put("days",days);
        result.put("counts",db.queryForList("""
            SELECT counted_at,counted_by,opening,net_cash,counted,counted-opening-net_cash AS variance
            FROM cash_counts WHERE business_day=? ORDER BY counted_at DESC LIMIT 5
            """,result.get("day_start")));
        return result;
    }

    @PostMapping("/counts")
    @Transactional
    public Map<String,Object> count(@Valid @RequestBody CashCount c, Principal actor){
        Drawer.requireOpen(db);
        var totals=today();
        if(!c.opening().equals(db.queryForObject("SELECT opening FROM drawer_days WHERE day=?",Long.class,totals.get("day_start"))))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        long net=((Number)totals.get("net")).longValue();
        if(db.update("""
            INSERT INTO cash_counts(id,business_day,counted_by,opening,net_cash,counted)
            VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING
            """,c.id(),totals.get("day_start"),actor.getName(),c.opening(),net,c.counted())!=1)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("variance",c.counted()-c.opening()-net);
    }
}
