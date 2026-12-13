package bd.dokan_ghor;

import java.security.Principal;
import java.time.*;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Expense(@NotNull UUID id, @NotNull LocalDate day,
               @NotBlank @Size(max=120) String description,
               @NotNull @Positive @Max(99999999999L) Long amount) {}

@RestController
@RequestMapping("/api/v1/analytics")
class Analytics {
    private final JdbcTemplate db;
    private static final ZoneId DHAKA=ZoneId.of("Asia/Dhaka");
    Analytics(JdbcTemplate db){this.db=db;}

    @PostMapping("/expenses")
    Map<String,UUID> record(@Valid @RequestBody Expense expense,Principal actor){
        if(expense.day().isAfter(LocalDate.now(DHAKA)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int posted=db.update("""
            INSERT INTO operating_expenses(id,business_day,description,amount,recorded_by)
            VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING
            """,expense.id(),expense.day(),expense.description().strip(),expense.amount(),actor.getName());
        if(posted==0 && !Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(SELECT FROM operating_expenses
            WHERE id=? AND business_day=? AND description=? AND amount=? AND recorded_by=?)
            """,Boolean.class,expense.id(),expense.day(),expense.description().strip(),expense.amount(),actor.getName())))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("id",expense.id());
    }

    @PostMapping("/expenses/{id}/void")
    Map<String,Boolean> cancel(@PathVariable UUID id,@Valid @RequestBody Reason body,Principal actor){
        int n=db.update("""
            INSERT INTO expense_voids(expense_id,actor,reason)
            SELECT id,?,? FROM operating_expenses WHERE id=? AND NOT EXISTS (SELECT 1 FROM staff_months WHERE expense_id=operating_expenses.id) ON CONFLICT DO NOTHING
            """,actor.getName(),body.reason().strip(),id);
        if(n!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("saved",true);
    }

    @GetMapping
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Map<String,Object> report(@RequestParam LocalDate start,@RequestParam LocalDate end){
        if(start.isAfter(end)||end.isAfter(LocalDate.now(DHAKA))||end.isAfter(start.plusDays(365)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var from=start.atStartOfDay(DHAKA).toOffsetDateTime();
        var until=end.plusDays(1).atStartOfDay(DHAKA).toOffsetDateTime();
        var activity=db.queryForList("""
            WITH events AS (
                SELECT sold_at AS stamp,sku,name,price,cost,1 AS qty
                FROM cash_sales s JOIN sale_items i ON s.id=i.sale_id
                WHERE sold_at>=? AND sold_at<?
                UNION ALL
                SELECT returned_at,sku,name,-price,-cost,-1 FROM sale_items
                WHERE returned_at>=? AND returned_at<?
            )
            SELECT (stamp AT TIME ZONE 'Asia/Dhaka')::date AS day,sku,max(name) AS name,
                   sum(qty) AS qty,sum(price) AS net,sum(cost) AS cost,
                   sum(CASE WHEN qty<0 THEN -price ELSE 0 END) AS refunds
            FROM events GROUP BY 1,sku ORDER BY 1,sku
            """,from,until,from,until);
        var stock=db.queryForList("""
            SELECT v.sku,v.name,v.reorder_level AS threshold,
                   count(u.token) FILTER (WHERE u.status='AVAILABLE' AND u.reserved_for IS NULL) AS qty,
                count(u.token) FILTER (WHERE u.reserved_for IS NOT NULL) AS held,
                count(u.token) FILTER (WHERE u.status='AVAILABLE') AS owned,
                   coalesce(sum(r.cost) FILTER(WHERE status='AVAILABLE'),0) AS valuation
            FROM variants v LEFT JOIN receipts r ON v.sku=r.sku
            LEFT JOIN units u ON r.id=u.receipt_id GROUP BY v.sku ORDER BY qty,v.name
            """);
        var expenses=db.queryForList("""
            SELECT id,business_day AS day,description,amount,recorded_by,
              EXISTS(SELECT 1 FROM staff_months WHERE expense_id=operating_expenses.id) AS payroll,v.reason,v.actor,v.posted FROM operating_expenses LEFT JOIN expense_voids v ON v.expense_id=id
            WHERE business_day BETWEEN ? AND ? ORDER BY business_day DESC, recorded_at DESC
            """,start,end);
        return Map.of("activity",activity,"stock",stock,"expenses",expenses);
    }
}
