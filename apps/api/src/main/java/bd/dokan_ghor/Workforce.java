package bd.dokan_ghor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record LeaveForm(@NotNull LocalDate starts,@NotNull LocalDate ends,@NotBlank @Size(max=300) String reason){}
record Adjustments(@NotNull LocalDate period,@NotNull Long revision,
 @NotNull @Min(0) @Max(99999999999L) Long bonus,@NotNull @Min(0) @Max(99999999999L) Long deduction,
 @NotNull @Min(0) @Max(99999999999L) Long advance,@NotNull @Size(max=300) String memo,
 @NotNull Boolean paid,@NotNull Long expected){}

@RestController
@RequestMapping("/api/v1")
class Workforce {
    private final JdbcTemplate db;
    private final Accounts accounts;
    private static final ZoneId ZONE=ZoneId.of("Asia/Dhaka");
    Workforce(JdbcTemplate db,Accounts accounts){this.db=db;this.accounts=accounts;}
    static void require(boolean valid){
        if(!valid)throw new ResponseStatusException(HttpStatus.CONFLICT);
    }
    static void lock(JdbcTemplate db,String login){
        require(!db.queryForList("SELECT login FROM employees WHERE login=? FOR UPDATE",login).isEmpty());
    }
    private List<Map<String,Object>> pay(LocalDate period,String who){
        var a=period.atStartOfDay(ZONE).toOffsetDateTime();
        var b=period.plusMonths(1).atStartOfDay(ZONE).toOffsetDateTime();
        return db.queryForList(People.EVENTS+"""
            , totals AS (SELECT cashier,sum(gross-refund) AS net FROM events GROUP BY cashier)
            SELECT e.login,e.full_name,e.employee_id,e.shift_start,u.active,m.salary,m.target,m.commission_bp,
                m.revision,m.bonus,m.advance,m.deduction,m.memo,m.paid_at,m.paid_by,
                coalesce(m.paid_net,t.net,0) AS net,
                coalesce(m.paid_commission,round(greatest(0,coalesce(t.net,0))*coalesce(m.commission_bp,0)/10000)) AS commission
            FROM employees e JOIN shop_users u USING(login)
            LEFT JOIN staff_months m ON e.login=m.login AND m.period=?
            LEFT JOIN totals t ON e.login=t.cashier
            WHERE (?='' OR e.login=?) ORDER BY net DESC,e.login
            """,a,b,a,b,period,who,who);
    }
    @GetMapping("/workforce")
    Map<String,Object> month(@RequestParam LocalDate period,Principal user,HttpServletRequest request){
        require(period.getDayOfMonth()==1);
        var who=request.isUserInRole("ADMIN")?"":user.getName();
        var end=period.plusMonths(1);
        return Map.of("pay",pay(period,who),"days",db.queryForList("""
            SELECT login,day,status,clock_in,clock_out,late FROM attendance
            WHERE day>=? AND day<? AND (?='' OR login=?) ORDER BY day,login
            """,period,end,who,who),"leave",db.queryForList("""
            SELECT id,login,starts,ends,reason,state,decided_by FROM leave_requests
            WHERE (?='' OR login=?) AND ((starts<? AND ends>=?) OR state='Pending')
            ORDER BY (state='Pending') DESC,id DESC
            """,who,who,end,period),"open",db.queryForList("""
            SELECT day FROM attendance WHERE login=? AND clock_in IS NOT NULL AND clock_out IS NULL
            """,user.getName()));
    }
    @PostMapping("/workforce/clock/{action}")
    @Transactional
    void clock(@PathVariable String action,Principal user){
        String login=user.getName();
        lock(db,login);
        if(action.equals("out")){
            require(db.update("""
                UPDATE attendance SET clock_out=clock_timestamp() WHERE login=?
                AND clock_in IS NOT NULL AND clock_out IS NULL
                """,login)==1);
            return;
        }
        require(action.equals("in"));
        require(db.update("""
            INSERT INTO attendance(login,day,status,recorded_by,clock_in,late)
            SELECT login,(now() AT TIME ZONE 'Asia/Dhaka')::date,'Present',login,now(),
                coalesce(date_trunc('minute',now() AT TIME ZONE 'Asia/Dhaka')::time>shift_start,false)
            FROM employees WHERE login=? AND NOT EXISTS
              (SELECT 1 FROM attendance WHERE login=? AND clock_in IS NOT NULL AND clock_out IS NULL)
            ON CONFLICT(login,day) DO UPDATE SET clock_in=excluded.clock_in,late=excluded.late
            WHERE attendance.status='Present' AND attendance.clock_in IS NULL
            """,login,login)==1);
    }
    @PostMapping("/workforce/leave")
    @Transactional
    void apply(@Valid @RequestBody LeaveForm form,Principal user){
        String login=user.getName();
        lock(db,login);
        require(!form.starts().isBefore(LocalDate.now(ZONE))&&!form.ends().isBefore(form.starts())
            &&!form.ends().isAfter(form.starts().plusDays(365)));
        require(db.update("""
            INSERT INTO leave_requests(login,starts,ends,reason)
            SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM leave_requests WHERE login=?
              AND state<>'Declined' AND starts<=? AND ends>=?)
            AND NOT EXISTS (SELECT 1 FROM attendance WHERE login=? AND day BETWEEN ? AND ?)
            """,login,form.starts(),form.ends(),form.reason().strip(),login,form.ends(),form.starts(),
                login,form.starts(),form.ends())==1);
    }
    @PostMapping("/team/leave/{id}")
    @Transactional
    void decide(@PathVariable long id,@RequestParam boolean approve,Principal actor){
        var names=db.queryForList("SELECT login FROM leave_requests WHERE id=?",String.class,id);
        require(names.size()==1);
        var login=names.getFirst();
        lock(db,login);
        String state=approve?"Approved":"Declined";
        require(db.update("""
            UPDATE leave_requests SET state=?,decided_by=?,decided_at=now()
            WHERE id=? AND state='Pending'
            """,state,actor.getName(),id)==1);
        if(approve){
            int days=db.queryForObject("SELECT ends-starts+1 FROM leave_requests WHERE id=?",Integer.class,id);
            require(db.update("""
                INSERT INTO attendance(login,day,status,recorded_by)
                SELECT login,starts+n,'Leave',? FROM leave_requests
                CROSS JOIN LATERAL generate_series(0,ends-starts) n WHERE id=? ON CONFLICT DO NOTHING
                """,actor.getName(),id)==days);
        }
        accounts.audit(actor.getName(),login,state+" leave #"+id);
    }
    @PutMapping("/team/payroll/{login}")
    @Transactional
    void save(@PathVariable String login,@Valid @RequestBody Adjustments form,Principal actor){
        var period=form.period();
        require(period.getDayOfMonth()==1);
        lock(db,login);
        var row=pay(period,login).getFirst();
        require(row.get("salary")!=null);
        long commission=((Number)row.get("commission")).longValue();
        long net=((Number)row.get("net")).longValue();
        long due=((Number)row.get("salary")).longValue()+commission+form.bonus()-form.deduction()-form.advance();
        require(due>=0&&due==form.expected());
        if(form.paid())require(period.plusMonths(1).compareTo(LocalDate.now(ZONE))<=0);
        require(db.update("""
            UPDATE staff_months SET bonus=?,deduction=?,advance=?,memo=?,revision=revision+1,
              paid_at=CASE WHEN ? THEN now() END,paid_by=?,paid_commission=?,paid_net=?
            WHERE login=? AND period=? AND revision=? AND paid_at IS NULL
            """,form.bonus(),form.deduction(),form.advance(),form.memo().strip(),form.paid(),
            form.paid()?actor.getName():null,form.paid()?commission:null,form.paid()?net:null,
            login,period,form.revision())==1);
        if(form.paid() && due>0){
            require(due<=99999999999L);
            UUID expense=UUID.randomUUID();
            db.update("""
                INSERT INTO operating_expenses(id,business_day,description,amount,recorded_by)
                VALUES(?,(now() AT TIME ZONE 'Asia/Dhaka')::date,?,?,?)
                """,expense,"Payroll "+YearMonth.from(period)+" / "+login,due,actor.getName());
            db.update("UPDATE staff_months SET expense_id=? WHERE login=? AND period=?",expense,login,period);
        }
        accounts.audit(actor.getName(),login,(form.paid()?"Recorded payment ":"Updated payroll ")+period);
    }
}
