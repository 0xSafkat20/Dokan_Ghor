package bd.dokan_ghor;

import java.security.Principal;
import java.time.*;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Terms(@NotNull LocalDate period,@NotNull @Min(0) @Max(99999999999L) Long salary,
 @NotNull @Min(0) @Max(99999999999L) Long target,@NotNull @Min(0) @Max(10000) Integer rate,
 @NotNull @Min(0) Long revision){}
record Attendance(@NotNull LocalDate day,@NotNull @Pattern(regexp="Present|Absent|Leave|Off") String status){}
record Contact(@NotNull @Size(max=300) String address,@NotNull @Email @Size(max=160) String email,@NotNull Long revision){}
record Photo(@NotNull @Size(max=120000) String data){}

@RestController
@RequestMapping("/api/v1/team")
class StaffRecords {
    private final JdbcTemplate db;
    private final Accounts accounts;
    StaffRecords(JdbcTemplate db,Accounts accounts){this.db=db;this.accounts=accounts;}
    private void check(int changed){
        if(changed!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
    }
    @PutMapping("/contacts/{id}")
    public void contact(@PathVariable UUID id,@Valid @RequestBody Contact p){
        check(db.update("UPDATE customers SET address=?,email=?,revision=revision+1 WHERE id=? AND revision=?",
            p.address().strip(),p.email().strip(),id,p.revision()));
    }
    @PutMapping("/{login}/terms")
    @Transactional
    public void terms(@PathVariable String login,@Valid @RequestBody Terms p,Principal actor){
        if(p.period().getDayOfMonth()!=1)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if(p.revision()==0)check(db.update("""
            INSERT INTO staff_months(login,period,salary,target,commission_bp)
            SELECT login,?,?,?,? FROM employees WHERE login=? ON CONFLICT DO NOTHING
            """,p.period(),p.salary(),p.target(),p.rate(),login));
        else check(db.update("""
            UPDATE staff_months SET salary=?,target=?,commission_bp=?,revision=revision+1
            WHERE login=? AND period=? AND revision=? AND paid_at IS NULL
            """,p.salary(),p.target(),p.rate(),login,p.period(),p.revision()));
        accounts.audit(actor.getName(),login,"Updated target and compensation for "+p.period());
    }
    @PutMapping("/{login}/attendance")
    @Transactional
    public void attendance(@PathVariable String login,@Valid @RequestBody Attendance p,Principal actor){
        Workforce.lock(db,login);
        if(p.day().isAfter(LocalDate.now(ZoneId.of("Asia/Dhaka"))))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        check(db.update("""
            INSERT INTO attendance(login,day,status,recorded_by)
            SELECT login,?,?,? FROM employees WHERE login=?
            ON CONFLICT(login,day) DO UPDATE SET status=excluded.status,recorded_by=excluded.recorded_by,recorded_at=now()
            WHERE (attendance.clock_in IS NULL OR excluded.status='Present') AND NOT EXISTS
            (SELECT 1 FROM leave_requests l WHERE l.login=attendance.login AND attendance.day BETWEEN starts AND ends AND state='Approved')
            """,p.day(),p.status(),actor.getName(),login));
        accounts.audit(actor.getName(),login,p.day()+" "+p.status());
    }
    @GetMapping("/{login}/photo")
    public Map<String,String> photo(@PathVariable String login){
        return Map.of("data",db.queryForObject("SELECT coalesce(photo,'') FROM employees WHERE login=?",String.class,login));
    }
    @PutMapping("/{login}/photo")
    @Transactional
    public void photo(@PathVariable String login,@Valid @RequestBody Photo p,Principal actor){
        if(!p.data().isEmpty()&&!p.data().matches("data:image/jpeg;base64,/9j/[A-Za-z0-9+/=]+"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        check(db.update("UPDATE employees SET photo=nullif(?,'') WHERE login=?",p.data(),login));
        accounts.audit(actor.getName(),login,"Changed employee photograph");
    }
}
