package bd.datatools;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.*;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Testcontainers
@SpringBootTest(properties={"ADMIN_PASSWORD=integration-admin"})
@AutoConfigureMockMvc
class InventoryTest {
    @Container
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:17-alpine");

    @DynamicPropertySource
    static void config(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url",pg::getJdbcUrl);
        r.add("spring.datasource.username",pg::getUsername);
        r.add("spring.datasource.password",pg::getPassword);
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;

    static final String sample = """
        {"id":"43851212-0ba0-41f4-9d1c-e08a91c610f3","sku":"BAG-BLU","name":"Blue bag",
        "category":"Bags","price":85000,"cost":60000,"reorder":3,"qty":10,
        "supplier":"Demo","invoice":"P-17","received":"2026-01-01","notes":""}
        """;

    private org.springframework.mock.web.MockHttpSession login(String username,String password) throws Exception {
        var result=mvc.perform(post("/login").with(csrf()).param("username",username).param("password",password))
            .andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/")).andReturn();
        return (org.springframework.mock.web.MockHttpSession)result.getRequest().getSession(false);
    }

    @Test
    void staffLifecycle() throws Exception {
        var owner=login("admin","integration-admin");
        mvc.perform(post("/api/v1/team").session(owner).with(csrf()).contentType("application/json").content("""
            {"login":"rafi_01","password":"integration-staff-one","print":false}
            """)).andExpect(status().isOk());
        var staff=login("rafi_01","integration-staff-one");
        mvc.perform(get("/api/v1/team").session(staff)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/print-jobs/DEMO").session(staff).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/team/rafi_01").session(owner).with(csrf()).contentType("application/json").content("""
            {"version":0,"active":true,"print":true}
            """)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/session").session(staff)).andExpect(status().isUnauthorized());
        var updated=login("rafi_01","integration-staff-one");
        mvc.perform(get("/api/v1/session").session(updated)).andExpect(jsonPath("$.print").value(true));
        mvc.perform(post("/api/v1/password").session(updated).with(csrf()).contentType("application/json").content("""
            {"current":"integration-staff-one","replacement":"integration-staff-two"}
            """)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/stock").session(updated)).andExpect(status().isUnauthorized());
        var fresh=login("rafi_01","integration-staff-two");
        mvc.perform(patch("/api/v1/team/rafi_01").session(owner).with(csrf()).contentType("application/json").content("""
            {"version":2,"active":false,"print":false}
            """)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/stock").session(fresh)).andExpect(status().isUnauthorized());
        mvc.perform(post("/login").with(csrf()).param("username","rafi_01").param("password","integration-staff-two"))
            .andExpect(redirectedUrl("/login?error"));
        mvc.perform(get("/api/v1/team/events").session(owner)).andExpect(jsonPath("$[0].subject").value("rafi_01"));
    }

    @Test @WithMockUser(username="admin",roles="ADMIN")
    @org.springframework.transaction.annotation.Transactional
    void cashCheckout() throws Exception {
        mvc.perform(post("/api/v1/customers").with(csrf()).contentType("application/json").content("""
            {"name":"Demo buyer","phone":"০১৭০০০০০০০০"}
            """)).andExpect(status().isOk()).andExpect(jsonPath("$.ending").value("0000"))
            .andExpect(jsonPath("$.phone").doesNotExist());
        mvc.perform(post("/api/v1/customers/lookup").with(csrf()).contentType("application/json").content("""
            {"phone":"+8801700000000"}
            """)).andExpect(status().isOk()).andExpect(jsonPath("$[0].name").value("Demo buyer"));
        String customer=db.queryForObject("SELECT id::text FROM customers WHERE name='Demo buyer'",String.class);
        mvc.perform(post("/api/v1/receipts").with(csrf()).contentType("application/json")
            .content(sample.replace("BAG-BLU","BAG-POS").replace("43851212","73851212")))
            .andExpect(status().isCreated());
        var tokens=db.queryForList("SELECT token::text FROM units JOIN receipts ON receipt_id=id WHERE sku='BAG-POS' LIMIT 2",String.class);
        String body="""
            {"id":"63851212-0ba0-41f4-9d1c-e08a91c610f3","tendered":200000,"customerId":"%s",
             "items":[{"token":"%s","revision":0},{"token":"%s","revision":0}]}
            """.formatted(customer,tokens.get(0),tokens.get(1));
        for(int retry=0;retry<2;retry++)
            mvc.perform(post("/api/v1/sales").with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(170000))
                .andExpect(jsonPath("$.change_due").value(30000));
        mvc.perform(get("/api/v1/customers/"+customer+"/sales"))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].total").value(170000))
            .andExpect(jsonPath("$[1]").doesNotExist());
        assertEquals(8L,db.queryForObject("SELECT count(*) FROM units JOIN receipts ON receipt_id=id WHERE sku='BAG-POS' AND status='AVAILABLE'",Long.class).longValue());
        long number=db.queryForObject("SELECT number FROM cash_sales WHERE customer_id=?::uuid",Long.class,customer);
        long code=db.queryForObject("SELECT code FROM units WHERE token=?::uuid",Long.class,tokens.get(0));
        String refund="""
            {"id":"11111111-0ba0-41f4-9d1c-e08a91c610f3","receipt":%d,"code":%d,"disposition":"AVAILABLE","reason":"Size"}
            """.formatted(number,code);
        for(int retry=0;retry<2;retry++)
            mvc.perform(post("/api/v1/returns").with(csrf()).contentType("application/json").content(refund))
                .andExpect(status().isOk()).andExpect(jsonPath("$.amount").value(85000))
                .andExpect(jsonPath("$.replay").value(retry==1));
        mvc.perform(get("/api/v1/returns/today")).andExpect(status().isOk())
            .andExpect(jsonPath("$.net").value(85000)).andExpect(jsonPath("$.refunds").value(85000));
        mvc.perform(post("/api/v1/returns/counts").with(csrf()).contentType("application/json").content("""
            {"id":"33333333-0ba0-41f4-9d1c-e08a91c610f3","opening":10000,"counted":94500}
            """)).andExpect(jsonPath("$.variance").value(-500));
        String day=java.time.LocalDate.now(java.time.ZoneId.of("Asia/Dhaka")).toString();
        String expense="""
            {"id":"12345678-0ba0-41f4-9d1c-e08a91c610f3","day":"%s","description":"Transport","amount":5000}
            """.formatted(day);
        for(int n=0;n<2;n++)
            mvc.perform(post("/api/v1/analytics/expenses").with(csrf()).contentType("application/json").content(expense))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/analytics").param("start",day).param("end",day))
            .andExpect(status().isOk()).andExpect(jsonPath("$.activity[0].net").value(85000))
            .andExpect(jsonPath("$.expenses[0].amount").value(5000)).andExpect(jsonPath("$.expenses[1]").doesNotExist());
        String resale="""
            {"id":"22222222-0ba0-41f4-9d1c-e08a91c610f3","tendered":85000,"items":[{"token":"%s","revision":0}]}
            """.formatted(tokens.get(0));
        mvc.perform(post("/api/v1/sales").with(csrf()).contentType("application/json").content(resale))
            .andExpect(status().isOk());
        mvc.perform(post("/api/v1/returns").with(csrf()).contentType("application/json")
            .content(refund.replace("11111111","11111112"))).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/sales").with(csrf()).contentType("application/json")
            .content(body.replace("63851212","63851213"))).andExpect(status().isConflict());
    }

    @Test @WithMockUser(roles="STAFF")
    void staffCannotReceiveOrReadCosts() throws Exception {
        mvc.perform(get("/api/v1/analytics")).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/analytics/expenses").with(csrf())).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/returns/today")).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/returns").with(csrf()).contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/customers/43851212-0ba0-41f4-9d1c-e08a91c610f3/sales"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/receipts").with(csrf()).contentType("application/json").content(sample))
            .andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/prices/BAG-BLU").with(csrf()).contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/prices/BAG-BLU")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/receipts?sku=BAG-BLU")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/stock")).andExpect(status().isOk());
    }

    @Test @WithMockUser(authorities={"ROLE_ADMIN","PRINT"})
    @org.springframework.transaction.annotation.Transactional
    void priceAndTagRevision() throws Exception {
        mvc.perform(post("/api/v1/receipts").with(csrf()).contentType("application/json")
            .content(sample.replace("BAG-BLU","BAG-RED").replace("43851212","56851212")))
            .andExpect(status().isCreated());
        String token=db.queryForObject("SELECT token::text FROM units JOIN receipts ON receipt_id=id WHERE sku='BAG-RED' LIMIT 1",String.class);
        String print="""
            {"revision":0,"tokens":["%s"],"reason":"Original"}
            """.formatted(token);
        String change="""
            {"revision":0,"price":92000,"reason":"Supplier adjustment"}
            """;
        mvc.perform(post("/api/v1/print-jobs/BAG-RED").with(csrf()).contentType("application/json").content(print))
            .andExpect(status().isOk());
        mvc.perform(patch("/api/v1/prices/BAG-RED").with(csrf()).contentType("application/json").content(change))
            .andExpect(status().isOk());
        mvc.perform(get("/api/v1/units").param("code",token)).andExpect(jsonPath("$[0].price").value(92000))
            .andExpect(jsonPath("$[0].revision").value(1)).andExpect(jsonPath("$[0].last_print_revision").value(0));
        mvc.perform(get("/api/v1/prices/BAG-RED")).andExpect(jsonPath("$[0].old_price").value(85000));
        mvc.perform(post("/api/v1/print-jobs/BAG-RED").with(csrf()).contentType("application/json").content(print))
            .andExpect(status().isConflict());
        mvc.perform(patch("/api/v1/prices/BAG-RED").with(csrf()).contentType("application/json").content(change))
            .andExpect(status().isConflict());
    }

    @Test @WithMockUser(authorities={"ROLE_ADMIN","PRINT"})
    void receiveOnce() throws Exception {
        mvc.perform(post("/api/v1/receipts").contentType("application/json").content(sample))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/receipts").with(csrf()).contentType("application/json").content(sample))
            .andExpect(status().isCreated());
        for (String body : new String[]{sample,sample.replace("43851212","43851213")})
            mvc.perform(post("/api/v1/receipts").with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isConflict());
        assertEquals(10L,db.queryForObject("select sum(delta) from movements",Long.class).longValue());
        assertEquals(10L,db.queryForObject("select count(distinct token) from units",Long.class).longValue());
        String token=db.queryForObject("select token::text from units limit 1",String.class);
        mvc.perform(get("/api/v1/units").param("code",token))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].price").value(85000))
            .andExpect(jsonPath("$[0].cost").doesNotExist());
        mvc.perform(get("/api/v1/stock")).andExpect(jsonPath("$[0].qty").value(10));
    }
}
