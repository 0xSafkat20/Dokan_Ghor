package bd.dokan_ghor;

import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@SpringBootApplication
@RestController
public class DokanGhor {
    private final Environment env;
    public DokanGhor(Environment env){this.env=env;}

    public static void main(String[] args) { SpringApplication.run(DokanGhor.class, args); }

    @GetMapping(value={"/","/store"},produces="text/html;charset=UTF-8")
    String page(HttpServletRequest request){
        return """
            <!doctype html><html lang="en"><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#112f24">
            <title>Dokan Ghor | %s</title></head><body><div id="root"></div>
            <script type="module" src="/assets/boot.js"></script></body></html>
            """.formatted("/store".equals(request.getServletPath())?"Shop":"Retail workspace");
    }

    @GetMapping({"/store.html","/index.html"})
    void legacyPage(HttpServletRequest request,HttpServletResponse response) throws java.io.IOException {
        response.sendRedirect(request.getRequestURI().endsWith("/store.html")?"/store":"/");
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http, Accounts accounts) throws Exception {
        var validateSession=new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,
                                            FilterChain chain) throws java.io.IOException,ServletException {
                var auth=SecurityContextHolder.getContext().getAuthentication();
                if(auth!=null && auth.getPrincipal() instanceof ShopUser user && !accounts.current(user)) {
                    SecurityContextHolder.clearContext();
                    var session=request.getSession(false);
                    if(session!=null)session.invalidate();
                    if(request.getRequestURI().startsWith("/api/"))response.setStatus(401);
                    else response.sendRedirect("/login");
                    return;
                }
                chain.doFilter(request,response);
            }
        };
        return http.addFilterBefore(validateSession,AuthorizationFilter.class)
            .authorizeHttpRequests(a -> a
            .requestMatchers("/store","/store.html","/assets/**","/api/v1/store","/api/v1/store/photo/*","/app.webmanifest","/shop.svg","/sw.js").permitAll()
            .requestMatchers("/api/v1/customers/*/sales").hasRole("ADMIN")
            .requestMatchers("/api/v1/analytics","/api/v1/analytics/**","/api/v1/returns","/api/v1/returns/**","/api/v1/team","/api/v1/team/**").hasRole("ADMIN")
            .requestMatchers("/api/v1/orders","/api/v1/orders/**").hasAnyRole("ADMIN","ORDER_HANDLER")
            .requestMatchers(org.springframework.http.HttpMethod.POST,"/api/v1/sales","/api/v1/customers","/api/v1/customers/**").hasAnyAuthority("ROLE_ADMIN","SELL")
            .requestMatchers("/api/v1/print-jobs/**").hasAuthority("PRINT")
            .requestMatchers("/api/v1/receipts/**","/api/v1/prices/**").hasRole("ADMIN")
            .anyRequest().authenticated())
            .formLogin(f -> f.loginPage("/login").loginProcessingUrl("/login").defaultSuccessUrl("/",true).permitAll())
            .logout(l -> l.logoutSuccessUrl("/login").permitAll())
            .exceptionHandling(e -> e.defaultAuthenticationEntryPointFor(
                (req,res,ex) -> res.sendError(401), req -> req.getRequestURI().startsWith("/api/")))
            .build();
    }

    @GetMapping("/api/v1/session")
    Map<String,Object> session(HttpServletRequest request, java.security.Principal user, CsrfToken csrf) {
        return Map.of("user",user.getName(),"csrf",csrf.getToken(),
            "admin",request.isUserInRole("ADMIN"),
            "sell",request.isUserInRole("ADMIN") || SecurityContextHolder.getContext().getAuthentication()
                .getAuthorities().stream().anyMatch(a->a.getAuthority().equals("SELL")),
            "orders",request.isUserInRole("ADMIN") || request.isUserInRole("ORDER_HANDLER"),
            "print",SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                .anyMatch(a->a.getAuthority().equals("PRINT")),
            "shop",env.getProperty("SHOP_NAME","Dokan_Ghor").replaceFirst("(?i)^(datatools|dokan_ghor|dokan ghor)$","Dokan_Ghor"));
    }
}
