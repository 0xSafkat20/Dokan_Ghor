package bd.dokan_ghor;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.server.ResponseStatusException;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.*;

import static org.junit.jupiter.api.Assertions.assertEquals;

// Separate database because the worker transactions commit independently.
@Testcontainers
@SpringBootTest(properties="ADMIN_PASSWORD=integration-admin")
class CheckoutConcurrencyTest {
    @Container
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:17-alpine");

    @DynamicPropertySource
    static void config(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url",pg::getJdbcUrl);
        r.add("spring.datasource.username",pg::getUsername);
        r.add("spring.datasource.password",pg::getPassword);
    }

    @Autowired Receiving receiving;
    @Autowired Checkout checkout;
    @Autowired JdbcTemplate db;

    private UUID receiveOne(String sku) {
        db.update("INSERT INTO drawer_days(day,opening,opened_by) VALUES((now() AT TIME ZONE 'Asia/Dhaka')::date,10000,'admin') ON CONFLICT DO NOTHING");
        UUID id=UUID.randomUUID();
        receiving.post(new Receipt(id,sku,"Bag","Bags",85000,60000,0,1,
            "Demo",sku,LocalDate.of(2026,1,1),""),"admin");
        return db.queryForObject("SELECT token FROM units WHERE receipt_id=?",UUID.class,id);
    }

    private CashOrder order(UUID token) {
        return new CashOrder(UUID.randomUUID(),List.of(new CartItem(token,0L)),85000L,null);
    }

    private Callable<String> attempt(CyclicBarrier start,CashOrder order,String actor) {
        return () -> {
            start.await(5,TimeUnit.SECONDS);
            try {
                return "receipt-"+checkout.pay(order,()->actor).get("number");
            } catch (ResponseStatusException ex) {
                if(ex.getStatusCode().value()!=409) throw ex;
                return "conflict";
            }
        };
    }

    private List<String> race(CashOrder first,CashOrder second,String secondActor) throws Exception {
        var start=new CyclicBarrier(2);
        var pool=Executors.newFixedThreadPool(2);
        try {
            var results=pool.invokeAll(List.of(attempt(start,first,"admin"),
                attempt(start,second,secondActor)),20,TimeUnit.SECONDS);
            return List.of(results.get(0).get(),results.get(1).get());
        } finally {
            pool.shutdownNow();
        }
    }

    private void verifySoldOnce(UUID token) {
        assertEquals("SOLD",db.queryForObject("SELECT status FROM units WHERE token=?",String.class,token));
        assertEquals(1,db.queryForObject("SELECT count(*) FROM sale_items WHERE token=?",Integer.class,token).intValue());
        assertEquals(1,db.queryForObject("SELECT count(*) FROM movements WHERE unit_token=? AND delta=-1",Integer.class,token).intValue());
    }

    @Test
    void competingCashiersSellOnlyOnce() throws Exception {
        db.update("INSERT INTO shop_users(login,password_hash,role) VALUES('cashier','unused','STAFF')");
        UUID token=receiveOne("RACE");
        var results=race(order(token),order(token),"cashier");
        assertEquals(1,Collections.frequency(results,"conflict"));
        verifySoldOnce(token);
    }

    @Test
    void concurrentRetryReturnsOriginalReceipt() throws Exception {
        UUID token=receiveOne("RETRY");
        var request=order(token);
        var results=race(request,request,"admin");
        var number=db.queryForObject("SELECT number FROM cash_sales WHERE id=?",Long.class,request.id());
        assertEquals(List.of("receipt-"+number,"receipt-"+number),results);
        verifySoldOnce(token);
    }
}
