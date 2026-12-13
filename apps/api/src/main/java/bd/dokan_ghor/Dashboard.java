package bd.dokan_ghor;

import java.security.Principal;
import java.time.*;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.*;
import org.springframework.web.bind.annotation.*;

@RestController
class Dashboard {
    private final JdbcTemplate db;
    Dashboard(JdbcTemplate db){this.db=db;}

    @GetMapping("/api/v1/dashboard")
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Map<String,Object> overview(HttpServletRequest request,Principal actor){
        boolean admin=request.isUserInRole("ADMIN");
        String login=actor.getName();
        ZoneId zone=ZoneId.of("Asia/Dhaka");
        LocalDate day=LocalDate.now(zone);
        var start=day.withDayOfMonth(1).atStartOfDay(zone).toOffsetDateTime();
        var today=day.atStartOfDay(zone).toOffsetDateTime();
        var end=day.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        var result=db.queryForMap("""
            WITH activity AS (
              SELECT sold_at AS stamp,total AS amount FROM cash_sales
              WHERE sold_at>=? AND sold_at<? AND (? OR cashier=?)
              UNION ALL
              SELECT i.returned_at,-i.price FROM sale_items i JOIN cash_sales s ON s.id=i.sale_id
              WHERE i.returned_at>=? AND i.returned_at<? AND (? OR s.cashier=?)
            )
            SELECT coalesce(sum(amount) FILTER(WHERE stamp>=?),0) AS day_net,
                   coalesce(sum(amount),0) AS month_net,
                   count(*) FILTER(WHERE amount>0) AS receipts,
                   coalesce(-sum(amount) FILTER(WHERE amount<0),0) AS refunds
            FROM activity
            """,start,end,admin,login,start,end,admin,login,today);
        result.put("day",day);
        result.put("drawer",db.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM drawer_days WHERE day=? AND closed_at IS NULL)",Boolean.class,day));
        result.put("recent",db.queryForList("""
            SELECT number,sold_at,cashier,total FROM cash_sales
            WHERE sold_at>=? AND sold_at<? AND (? OR cashier=?) ORDER BY sold_at DESC,number DESC LIMIT 6
            """,start,end,admin,login));
        if(admin){
            result.put("leave_pending",db.queryForObject("SELECT count(*) FROM leave_requests WHERE state='Pending'",Long.class));
            result.put("employees",db.queryForObject(
                "SELECT count(*) FROM shop_users WHERE active AND role='STAFF'",Long.class));
            result.put("customers",db.queryForObject("SELECT count(*) FROM customers",Long.class));
        }else{
            result.put("profile",db.queryForList("""
                SELECT employee_id,full_name,designation,joined,phone,address,email,
                    coalesce((SELECT commission_bp FROM staff_months WHERE login=e.login AND period=?),0) AS commission_bp,
                    coalesce((SELECT target FROM staff_months WHERE login=e.login AND period=?),0) AS target
                FROM employees e WHERE login=?
                """,day.withDayOfMonth(1),day.withDayOfMonth(1),login));
        }
        if(admin || request.isUserInRole("ORDER_HANDLER")){
            result.put("pending",db.queryForObject("""
                SELECT count(*) FROM web_orders WHERE state IN ('NEW','CONFIRMED') AND (? OR assigned=?)
                """,Long.class,admin,login));
        }
        var week=day.minusDays(6).atStartOfDay(zone).toOffsetDateTime();
        result.put("week",db.queryForList("""
            WITH activity AS (
              SELECT sold_at AS stamp,total AS amount FROM cash_sales
              WHERE sold_at>=? AND sold_at<? AND (? OR cashier=?)
              UNION ALL
              SELECT i.returned_at,-i.price FROM sale_items i JOIN cash_sales s ON s.id=i.sale_id
              WHERE i.returned_at>=? AND i.returned_at<? AND (? OR s.cashier=?)
            )
            SELECT (stamp AT TIME ZONE 'Asia/Dhaka')::date AS day,sum(amount) AS net
            FROM activity GROUP BY 1 ORDER BY 1
            """,week,end,admin,login,week,end,admin,login));
        return result;
    }
}
