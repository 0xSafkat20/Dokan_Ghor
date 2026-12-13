package bd.dokan_ghor;

import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record NewStaff(@NotBlank @Pattern(regexp="[a-z][a-z0-9_-]{2,31}") String login,
                @NotBlank String password, boolean print, Boolean sell, Boolean orders) {}
record Access(@NotNull @PositiveOrZero Long version, @NotNull Boolean active, @NotNull Boolean print, Boolean sell, Boolean orders) {}
record PasswordChange(@NotBlank String current, @NotBlank String replacement) {}

class ShopUser extends User {
    final long version;
    ShopUser(String login, String hash, String role, boolean active, boolean print, boolean sell, boolean orders, long version) {
        super(login,hash,active,true,true,true,AuthorityUtils.commaSeparatedStringToAuthorityList(
            "ROLE_"+role+(print?",PRINT":"")+(sell?",SELL":"")+(sell&&orders?",ROLE_ORDER_HANDLER":"")));
        this.version=version;
    }
}

@Service
class Accounts implements UserDetailsService {
    final JdbcTemplate db;
    final PasswordEncoder encoder=PasswordEncoderFactories.createDelegatingPasswordEncoder();
    Accounts(JdbcTemplate db) { this.db=db; }

    @Bean
    PasswordEncoder passwordEncoder() { return encoder; }

    @Bean
    ApplicationRunner bootstrap(Environment env) {
        return args -> {
            if (db.queryForObject("SELECT count(*) FROM shop_users",Long.class)==0) {
                db.update("""
                    INSERT INTO shop_users(login,password_hash,role,can_print)
                    VALUES('admin',?,'ADMIN',true) ON CONFLICT DO NOTHING
                    """,hash(env.getRequiredProperty("ADMIN_PASSWORD")));
            }
        };
    }

    String hash(String password) {
        if(password.isBlank() || password.length()<12 || password.getBytes(StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return encoder.encode(password);
    }

    public UserDetails loadUserByUsername(String name) {
        return db.query("SELECT * FROM shop_users WHERE login=?", (r,n) ->
            new ShopUser(r.getString("login"),r.getString("password_hash"),r.getString("role"),
                r.getBoolean("active"),r.getBoolean("can_print"),r.getBoolean("can_sell"),r.getBoolean("can_orders"),r.getLong("version")),name)
            .stream().findFirst().orElseThrow(()->new UsernameNotFoundException("Unknown account"));
    }

    boolean current(ShopUser user) {
        return Boolean.TRUE.equals(db.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM shop_users WHERE login=? AND active AND version=?)",
            Boolean.class,user.getUsername(),user.version));
    }

    void audit(String actor,String subject,String action) {
        db.update("INSERT INTO account_events(actor,subject,action) VALUES(?,?,?)",actor,subject,action);
    }
}

@RestController
@RequestMapping("/api/v1")
class AccountApi {
    private final Accounts accounts;
    private final JdbcTemplate db;
    AccountApi(Accounts accounts, JdbcTemplate db) { this.accounts=accounts; this.db=db; }

    @GetMapping("/team")
    List<Map<String,Object>> team() {
        return db.queryForList("SELECT login,active,can_print,can_sell,can_orders,version FROM shop_users WHERE role='STAFF' ORDER BY login");
    }

    @GetMapping("/team/events")
    List<Map<String,Object>> events() {
        return db.queryForList("SELECT * FROM account_events ORDER BY id DESC LIMIT 50");
    }

    @PostMapping("/team")
    @Transactional
    public Map<String,String> create(@Valid @RequestBody NewStaff data, Principal actor) {
        if (data.login().equals("staff") || db.update("""
            INSERT INTO shop_users(login,password_hash,role,can_print,can_sell,can_orders)
            VALUES(?,?,'STAFF',?,?,?) ON CONFLICT DO NOTHING
            """,data.login(),accounts.hash(data.password()),data.print(),!Boolean.FALSE.equals(data.sell()),!Boolean.FALSE.equals(data.orders()))!=1)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        db.update("INSERT INTO employees(login,full_name) VALUES(?,?)",data.login(),data.login());
        accounts.audit(actor.getName(),data.login(),data.print()?"Created with printing":"Created without printing");
        return Map.of("login",data.login());
    }

    @PatchMapping("/team/{login}")
    @Transactional
    public Map<String,String> access(@PathVariable String login,@Valid @RequestBody Access data,Principal actor) {
        int changed=db.update("""
            UPDATE shop_users SET active=?,can_print=?,can_sell=coalesce(?,can_sell),can_orders=coalesce(?,can_orders),version=version+1
            WHERE login=? AND role='STAFF' AND version=?
            """,data.active(),data.print(),data.sell(),data.orders(),login,data.version());
        if(changed!=1)throw new ResponseStatusException(HttpStatus.CONFLICT);
        accounts.audit(actor.getName(),login,(data.active()?"Enabled":"Disabled")+
            (data.print()?", printing allowed":", printing blocked")+", sales="+data.sell()+", orders="+data.orders()+", sessions revoked");
        return Map.of("login",login);
    }

    @PostMapping("/password")
    @Transactional
    public Map<String,Boolean> password(@Valid @RequestBody PasswordChange data,Principal actor) {
        String login=actor.getName();
        String old=db.queryForObject("SELECT password_hash FROM shop_users WHERE login=? FOR UPDATE",String.class,login);
        if(!accounts.encoder.matches(data.current(),old) || accounts.encoder.matches(data.replacement(),old))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("UPDATE shop_users SET password_hash=?,version=version+1 WHERE login=?",
            accounts.hash(data.replacement()),login);
        accounts.audit(login,login,"Password changed, sessions revoked");
        return Map.of("changed",true);
    }
}
