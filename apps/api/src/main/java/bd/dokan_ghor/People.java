package bd.dokan_ghor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Employee(@NotBlank @Size(max=120) String name,@NotBlank @Size(max=32) String phone,
 @NotBlank @Size(max=300) String address,@Email @Size(max=160) @NotNull String email,
 @NotNull @Size(max=80) String designation,@Size(max=120) String emergency,LocalTime shift_start,@PastOrPresent LocalDate joined,@NotNull Long revision){}

@RestController
@RequestMapping("/api/v1/team")
class People {
    private final JdbcTemplate db;
    private final Accounts accounts;
    People(JdbcTemplate db,Accounts accounts){this.db=db;this.accounts=accounts;}

    @PutMapping("/{login}/profile")
    @Transactional
    public Map<String,Boolean> update(@PathVariable String login,@Valid @RequestBody Employee p,Principal actor){
        if(db.update("""
            UPDATE employees SET full_name=?,phone=?,address=?,email=?,designation=?,emergency=coalesce(?,emergency),shift_start=?,joined=?,revision=revision+1
            WHERE login=? AND revision=?
            """,p.name().strip(),Customers.normalize(p.phone()),p.address().strip(),p.email().strip(),
            p.designation().strip(),p.emergency(),p.shift_start(),p.joined(),login,p.revision())!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
        accounts.audit(actor.getName(),login,"Updated employee details");
        return Map.of("saved",true);
    }

    static final String EVENTS="""
        WITH events AS (
          SELECT id,number,cashier,customer_id,sold_at AS at_time,total AS gross,0::bigint AS refund,
            cashier AS processed_by FROM cash_sales WHERE sold_at>=? AND sold_at<?
          UNION ALL
          SELECT s.id,s.number,s.cashier,s.customer_id,i.returned_at,0,i.price,i.returned_by
          FROM sale_items i JOIN cash_sales s ON i.sale_id=s.id WHERE i.returned_at>=? AND i.returned_at<?
        )
        """;

    @GetMapping("/reports/{kind}")
    List<Map<String,Object>> rows(@PathVariable String kind,@RequestParam String month, @RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate through){
        YearMonth ym;
        try{ym=YearMonth.parse(month);}
        catch(java.time.DateTimeException ex){throw new ResponseStatusException(HttpStatus.BAD_REQUEST);}
        var zone=ZoneId.of("Asia/Dhaka");
        var a=ym.atDay(1).atStartOfDay(zone).toOffsetDateTime();
        var b=ym.plusMonths(1).atDay(1).atStartOfDay(zone).toOffsetDateTime();
        if(from!=null||through!=null){
            if(kind.equals("employees")||from==null||through==null||through.isBefore(from)||through.isAfter(from.plusDays(365)))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            a=from.atStartOfDay(zone).toOffsetDateTime();
            b=through.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        }
        return switch(kind){
            case "employees" -> db.queryForList(EVENTS+"""
                SELECT e.employee_id,e.login,e.full_name,e.phone,e.address,e.email,e.designation,e.joined,e.emergency,e.shift_start,
                  coalesce(m.target,0) AS target,coalesce(m.salary,0) AS salary,coalesce(m.commission_bp,0) AS commission_bp,
                  coalesce(m.revision,0) AS terms_revision,round(greatest(0,coalesce(sum(gross-refund),0))*coalesce(m.commission_bp,0)/10000) AS commission,
                  (SELECT string_agg(to_char(day,'DD')||' '||status, ', ' ORDER BY day)
                     FROM attendance WHERE login=e.login AND day>=? AND day<?) AS attendance,
                  u.active,e.revision,count(x.id) FILTER(WHERE gross>0) AS orders,
                  coalesce(sum(gross),0) AS gross,coalesce(sum(refund),0) AS refunds,
                  coalesce(sum(gross-refund),0) AS net
                FROM employees e JOIN shop_users u USING(login) LEFT JOIN events x ON e.login=x.cashier
                LEFT JOIN staff_months m ON m.login=e.login AND m.period=?
                GROUP BY e.login,u.active,m.login,m.period ORDER BY net DESC,e.employee_id
                """,a,b,a,b,ym.atDay(1),ym.plusMonths(1).atDay(1),ym.atDay(1));
            case "customers" -> db.queryForList(EVENTS+"""
                SELECT c.id,c.name,c.phone,c.address,c.email,c.revision,c.created_by,
                  stats.purchases,stats.last_purchase,
                  CASE WHEN stats.purchases=0 THEN 'Prospect'
                       WHEN stats.last_purchase<((now() AT TIME ZONE 'Asia/Dhaka')::date-90) THEN 'Inactive'
                       WHEN stats.purchases>=10 THEN 'VIP' WHEN stats.purchases>=5 THEN 'Regular'
                       WHEN stats.purchases>=2 THEN 'Returning' ELSE 'New' END AS segment, (c.created_at AT TIME ZONE 'Asia/Dhaka')::date AS registered,
                  count(x.id) FILTER(WHERE gross>0) AS orders,coalesce(sum(gross),0) AS gross,
                  coalesce(sum(refund),0) AS refunds,coalesce(sum(gross-refund),0) AS net
                FROM customers c LEFT JOIN events x ON c.id=x.customer_id
                CROSS JOIN LATERAL (SELECT count(*) AS purchases,max((s.sold_at AT TIME ZONE 'Asia/Dhaka')::date) AS last_purchase
                    FROM cash_sales s WHERE s.customer_id=c.id AND EXISTS
                    (SELECT 1 FROM sale_items i WHERE i.sale_id=s.id AND i.refund_id IS NULL)) stats
                WHERE (c.created_at>=? AND c.created_at<?) OR x.id IS NOT NULL
                GROUP BY c.id,stats.purchases,stats.last_purchase ORDER BY c.name,c.id
                """,a,b,a,b,a,b);
            case "sales" -> db.queryForList(EVENTS+"""
                SELECT x.number,(x.at_time AT TIME ZONE 'Asia/Dhaka') AS occurred,x.cashier,x.processed_by,
                  s.source AS channel,CASE WHEN x.gross>0 THEN s.delivery ELSE 0 END AS delivery,s.notes,
                  x.customer_id,s.customer_name,x.gross,x.refund AS refunds,x.gross-x.refund AS net
                FROM events x JOIN cash_sales s ON x.id=s.id
                ORDER BY x.at_time DESC,x.number
                """,a,b,a,b);
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        };
    }
}
