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

record DrawerAction(@NotNull java.time.LocalDate day,@NotNull @Min(0) @Max(99999999999L) Long cash,Long expected){}
record Exchange(@Positive long original,@Positive long code,@Positive long replacement){}

@RestController
@RequestMapping("/api/v1/returns")
class Drawer {
    private final JdbcTemplate db;
    Drawer(JdbcTemplate db){this.db=db;}

    static void requireOpen(JdbcTemplate db){
        if(db.queryForList("""
            SELECT day FROM drawer_days WHERE day=(now() AT TIME ZONE 'Asia/Dhaka')::date
            AND closed_at IS NULL FOR SHARE
            """).isEmpty())throw new ResponseStatusException(HttpStatus.LOCKED);
    }

    @PostMapping("/open")
    Map<String,Boolean> open(@Valid @RequestBody DrawerAction action,Principal actor){
        if(db.update("""
            INSERT INTO drawer_days(day,opening,opened_by)
            SELECT ?::date,?,? WHERE ?::date=(now() AT TIME ZONE 'Asia/Dhaka')::date
            ON CONFLICT DO NOTHING
            """,action.day(),action.cash(),actor.getName(),action.day())!=1)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("saved",true);
    }

    @PostMapping("/close")
    @Transactional
    public Map<String,Long> close(@Valid @RequestBody DrawerAction action,Principal actor){
        var row=db.queryForList("SELECT opening FROM drawer_days WHERE day=? AND closed_at IS NULL FOR UPDATE",action.day());
        if(row.isEmpty())throw new ResponseStatusException(HttpStatus.CONFLICT);
        long net=netFor(db,action.day());
        long expected=(Long)row.getFirst().get("opening")+net;
        if(action.expected()!=null && action.expected()!=expected)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        db.update("UPDATE drawer_days SET closed_at=now(),closed_by=?,counted=?,net=? WHERE day=?",
            actor.getName(),action.cash(),net,action.day());
        return Map.of("expected",expected,"variance",action.cash()-expected);
    }

    static long netFor(JdbcTemplate db,java.time.LocalDate day){
        return db.queryForObject("""
            SELECT coalesce((SELECT sum(total+delivery) FROM cash_sales WHERE (sold_at AT TIME ZONE 'Asia/Dhaka')::date=?),0)
             - coalesce((SELECT sum(price) FROM sale_items WHERE (returned_at AT TIME ZONE 'Asia/Dhaka')::date=?),0)
            """,Long.class,day,day);
    }

    @PostMapping("/exchange")
    Map<String,Boolean> exchange(@Valid @RequestBody Exchange e,Principal actor){
        int n=db.update("""
            INSERT INTO exchanges(refund_id,replacement,actor)
            SELECT i.refund_id,b.id,? FROM sale_items i JOIN cash_sales a ON a.id=i.sale_id
            JOIN cash_sales b ON b.number=? WHERE a.number=? AND i.code=? AND b.number>a.number
            AND b.sold_at>=i.returned_at AND b.customer_id IS NOT DISTINCT FROM a.customer_id
            ON CONFLICT DO NOTHING
            """,actor.getName(),e.replacement(),e.original(),e.code());
        if(n!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("saved",true);
    }
}
