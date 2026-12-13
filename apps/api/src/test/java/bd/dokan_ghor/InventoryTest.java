package bd.dokan_ghor;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"ADMIN_PASSWORD=integration-admin"})
@AutoConfigureMockMvc
class InventoryTest {
    @DynamicPropertySource
    static void config(DynamicPropertyRegistry r) {
        TestDatabase.configure(r);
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
        // Existing integrations can omit the new permission flags.
        var owner=login("admin","integration-admin");
        mvc.perform(post("/api/v1/team").session(owner).with(csrf()).contentType("application/json").content("""
            {"login":"rafi_01","password":"integration-staff-one","print":false}
            """)).andExpect(status().isOk());
        var staff=login("rafi_01","integration-staff-one");
        mvc.perform(get("/api/v1/team").session(staff)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/print-jobs/DEMO").session(staff).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/team/rafi_01").session(owner).with(csrf()).contentType("application/json").content("""
            {"version":0,"active":true,"print":true,"sell":false,"orders":false}
            """)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/session").session(staff)).andExpect(status().isUnauthorized());
        var updated=login("rafi_01","integration-staff-one");
        mvc.perform(get("/api/v1/session").session(updated)).andExpect(jsonPath("$.print").value(true));
        mvc.perform(get("/api/v1/session").session(updated))
            .andExpect(jsonPath("$.sell").value(false)).andExpect(jsonPath("$.orders").value(false));
        mvc.perform(get("/api/v1/dashboard").session(updated)).andExpect(status().isOk())
            .andExpect(jsonPath("$.profile[0].full_name").value("rafi_01"))
            .andExpect(jsonPath("$.employees").doesNotExist()).andExpect(jsonPath("$.pending").doesNotExist());
        mvc.perform(get("/api/v1/dashboard").session(owner)).andExpect(status().isOk())
            .andExpect(jsonPath("$.employees").isNumber()).andExpect(jsonPath("$.profile").doesNotExist());
        mvc.perform(get("/api/v1/orders").session(updated)).andExpect(status().isForbidden());
        for(String path:new String[]{"sales","customers","customers/lookup","orders/"+java.util.UUID.randomUUID()})
            mvc.perform(post("/api/v1/"+path).session(updated).with(csrf()).contentType("application/json").content("{}"))
                .andExpect(status().isForbidden());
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
        db.update("INSERT INTO drawer_days(day,opening,opened_by) VALUES((now() AT TIME ZONE 'Asia/Dhaka')::date,10000,'admin') ON CONFLICT DO NOTHING");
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
        mvc.perform(post("/api/v1/analytics/expenses/12345678-0ba0-41f4-9d1c-e08a91c610f3/void")
            .with(csrf()).contentType("application/json").content("{\"reason\":\"Wrong amount\"}"))
            .andExpect(status().isOk());
        mvc.perform(get("/api/v1/analytics").param("start",day).param("end",day))
            .andExpect(jsonPath("$.expenses[0].reason").value("Wrong amount"));
        String resale="""
            {"id":"22222222-0ba0-41f4-9d1c-e08a91c610f3","customerId":"%s","tendered":85000,"items":[{"token":"%s","revision":0}]}
            """.formatted(customer,tokens.get(0));
        mvc.perform(post("/api/v1/sales").with(csrf()).contentType("application/json").content(resale))
            .andExpect(status().isOk());
        mvc.perform(post("/api/v1/returns").with(csrf()).contentType("application/json")
            .content(refund.replace("11111111","11111112"))).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/sales").with(csrf()).contentType("application/json")
            .content(body.replace("63851212","63851213"))).andExpect(status().isConflict());
        long replacement=db.queryForObject("SELECT number FROM cash_sales WHERE id='22222222-0ba0-41f4-9d1c-e08a91c610f3'",Long.class);
        mvc.perform(post("/api/v1/returns/exchange").with(csrf()).contentType("application/json").content("""
            {"original":%d,"code":%d,"replacement":%d}
            """.formatted(number,code,replacement))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/returns/close").with(csrf()).contentType("application/json").content("""
            {"day":"%s","cash":180000}
            """.formatted(day))).andExpect(status().isOk()).andExpect(jsonPath("$.variance").value(0));
        mvc.perform(post("/api/v1/sales").with(csrf()).contentType("application/json")
            .content(body.replace("63851212","63851214"))).andExpect(status().is(423));
    }

    @Test @WithMockUser(roles="STAFF")
    void staffCannotReceiveOrReadCosts() throws Exception {
        mvc.perform(get("/api/v1/receipts/suppliers")).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/returns/close").with(csrf())).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/receipts/purchases")).andExpect(status().isForbidden());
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

    @Test @WithMockUser(username="admin",roles="ADMIN")
    @org.springframework.transaction.annotation.Transactional
    void supplierHistory() throws Exception {
        for(String sku : new String[]{"BAG-A","BAG-B"})
            mvc.perform(post("/api/v1/receipts").with(csrf()).contentType("application/json")
                .content(sample.replace("BAG-BLU",sku).replace("Demo","Vendor_X")
                    .replace("43851212-0ba0-41f4-9d1c-e08a91c610f3",java.util.UUID.randomUUID().toString())))
                .andExpect(status().isCreated());
        String base="/api/v1/receipts/suppliers";
        long code=db.queryForObject("SELECT code FROM units JOIN receipts ON receipt_id=id WHERE sku='BAG-A' LIMIT 1",Long.class);
        String payment="""
            {"id":"11223344-0ba0-41f4-9d1c-e08a91c610f3","supplier":"Vendor_X","reference":"PAY","amount":30000}
            """;
        for(int n=0;n<2;n++)mvc.perform(post(base+"/entries").with(csrf()).contentType("application/json")
            .content(payment)).andExpect(status().isOk());
        mvc.perform(post(base+"/entries").with(csrf()).contentType("application/json").content("""
            {"id":"11223345-0ba0-41f4-9d1c-e08a91c610f3","supplier":"Vendor_X","reference":"RET","code":%d}
            """.formatted(code))).andExpect(status().isOk());
        assertEquals("SUPPLIER_RETURN",db.queryForObject("SELECT status FROM units WHERE code=?",String.class,code));
        mvc.perform(get(base)).andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.name=='Vendor_X')].paid").value(org.hamcrest.Matchers.contains("30000")))
            .andExpect(jsonPath("$[?(@.name=='Vendor_X')].returned").value(org.hamcrest.Matchers.contains("60000")));
        mvc.perform(get("/api/v1/receipts/purchases").param("q","vendor_x"))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].sku").value("BAG-A"))
            .andExpect(jsonPath("$[1].sku").value("BAG-B")).andExpect(jsonPath("$[1].cost").value(60000));
        mvc.perform(get("/api/v1/receipts/purchases").param("q","%"))
            .andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/api/v1/receipts/purchases").param("page","-1")).andExpect(status().isBadRequest());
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
    @Test
    @org.springframework.transaction.annotation.Transactional
    void clothingAndRepricing() throws Exception {
        var owner=login("admin","integration-admin");
        String receipt=sample.replace("BAG-BLU","SHIRT-M").replace("43851212","93851212")
            .replace("{","{\"size\":\"M\",\"colour\":\"Blue\",\"profit\":25000,");
        mvc.perform(post("/api/v1/receipts").session(owner).with(csrf()).contentType("application/json")
            .content(receipt)).andExpect(status().isCreated());
        String restock=receipt.replace("93851212","93851213").replace("60000","61000")
            .replace("85000","86000").replace("P-17","P-18").replace("{","{\"revision\":0,");
        mvc.perform(post("/api/v1/receipts").session(owner).with(csrf()).contentType("application/json")
            .content(restock)).andExpect(status().isCreated());
        assertEquals(86000L,db.queryForObject("SELECT price FROM variants WHERE sku='SHIRT-M'",Long.class));
        mvc.perform(post("/api/v1/receipts").session(owner).with(csrf()).contentType("application/json")
            .content(restock.replace("93851213","93851214"))).andExpect(status().isConflict());
        var image=new java.awt.image.BufferedImage(8,8,java.awt.image.BufferedImage.TYPE_INT_RGB);
        var bytes=new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(image,"jpeg",bytes);
        String encoded=java.util.Base64.getEncoder().encodeToString(bytes.toByteArray());
        mvc.perform(put("/api/v1/team/products/SHIRT-M").session(owner).with(csrf()).contentType("application/json")
            .content("{\"size\":\"M\",\"colour\":\"Blue\",\"photo\":\""+encoded+"\"}")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/store/photo/SHIRT-M")).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/team/listing/SHIRT-M").session(owner).with(csrf()).param("publish","true"))
            .andExpect(status().isOk());
        mvc.perform(get("/api/v1/store/photo/SHIRT-M")).andExpect(status().isOk()).andExpect(content().contentType("image/jpeg"));
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void commerceFlow() throws Exception {
        var owner=login("admin","integration-admin");
        mvc.perform(post("/api/v1/team").session(owner).with(csrf()).contentType("application/json").content("""
            {"login":"shop_test","password":"sample-only-password","print":false}
            """)).andExpect(status().isOk());
        var employee=login("shop_test","sample-only-password");
        String month=java.time.YearMonth.now(java.time.ZoneId.of("Asia/Dhaka")).toString();
        mvc.perform(put("/api/v1/team/shop_test/profile").session(owner).with(csrf()).contentType("application/json").content("""
            {"name":"Sam","phone":"01700000000","address":"Test Road","email":"","designation":"Sales","revision":0}
            """)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/team/reports/employees").session(employee).param("month",month))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/receipts").session(owner).with(csrf()).contentType("application/json")
            .content(sample.replace("BAG-BLU","WEB-TEST").replace("43851212","83851212"))).andExpect(status().isCreated());
        mvc.perform(get("/api/v1/store")).andExpect(status().isOk()).andExpect(jsonPath("$.products").isEmpty());
        mvc.perform(post("/api/v1/team/listing/WEB-TEST").session(owner).with(csrf()).param("publish","true"))
            .andExpect(status().isOk());
        mvc.perform(get("/api/v1/store")).andExpect(jsonPath("$.products[0].price").value(85000))
            .andExpect(jsonPath("$.products[0].cost").doesNotExist());
        String id=java.util.UUID.randomUUID().toString();
        String order="""
            {"id":"%s","buyer":"Test Guest","phone":"01711111111","address":"Test Street",
             "lines":[{"sku":"WEB-TEST","qty":1,"price":85000}]}
            """.formatted(id);
        mvc.perform(post("/api/v1/store").contentType("application/json").content(order)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/store").with(csrf()).contentType("application/json").content(order)).andExpect(status().isOk());
        String other=java.util.UUID.randomUUID().toString();
        mvc.perform(post("/api/v1/store").with(csrf()).contentType("application/json")
            .content(order.replace(id,other).replace("\"qty\":1","\"qty\":10"))).andExpect(status().isOk());
        String url="/api/v1/orders/"+id;
        mvc.perform(post(url).session(employee).with(csrf()).contentType("application/json")
            .content("{\"action\":\"CONFIRMED\"}")).andExpect(status().isOk());
        mvc.perform(post("/api/v1/orders/"+other).session(owner).with(csrf()).contentType("application/json")
            .content("{\"action\":\"CONFIRMED\"}")).andExpect(status().isConflict());
        mvc.perform(get("/api/v1/store")).andExpect(jsonPath("$.products[0].qty").value(9));
        mvc.perform(post(url).session(owner).with(csrf()).contentType("application/json")
            .content("{\"action\":\"RELEASE\"}")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/store")).andExpect(jsonPath("$.products[0].qty").value(10));
        mvc.perform(post(url).session(employee).with(csrf()).contentType("application/json")
            .content("{\"action\":\"CONFIRMED\"}")).andExpect(status().isOk());
        long code=db.queryForObject("SELECT code FROM units JOIN receipts ON receipt_id=id WHERE sku='WEB-TEST' AND reserved_for IS NOT NULL LIMIT 1",Long.class);
        db.update("INSERT INTO drawer_days(day,opening,opened_by) VALUES((now() AT TIME ZONE 'Asia/Dhaka')::date,0,'admin')");
        mvc.perform(get("/api/v1/orders").session(employee))
            .andExpect(jsonPath("$[?(@.state=='CONFIRMED')].held").value(org.hamcrest.Matchers.contains(Long.toString(code))));
        var token=db.queryForObject("SELECT token FROM units WHERE code=?",java.util.UUID.class,code);
        mvc.perform(post("/api/v1/sales").session(employee).with(csrf()).contentType("application/json").content("""
            {"id":"%s","items":[{"token":"%s","revision":0}],"tendered":85000}
            """.formatted(java.util.UUID.randomUUID(),token))).andExpect(status().isConflict());
        db.update("UPDATE variants SET price=92000,revision=revision+1 WHERE sku='WEB-TEST'");
        mvc.perform(post(url).session(employee).with(csrf()).contentType("application/json")
            .content("{\"action\":\"PAID\",\"codes\":[999999]}")).andExpect(status().isConflict());
        String paid="{\"action\":\"PAID\",\"delivery\":6000,\"codes\":["+code+"]}";
        mvc.perform(post(url).session(employee).with(csrf()).contentType("application/json").content(paid))
            .andExpect(status().isOk()).andExpect(jsonPath("$.cashier").value("shop_test"))
            .andExpect(jsonPath("$.delivery").value(6000)).andExpect(jsonPath("$.tendered").value(91000))
            .andExpect(jsonPath("$.source").value("Website"));
        mvc.perform(post(url).session(employee).with(csrf()).contentType("application/json").content(paid))
            .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/team/reports/sales").session(owner).param("month",month))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].channel").value("Website"))
            .andExpect(jsonPath("$[0].net").value(85000));
        mvc.perform(get("/api/v1/team/reports/customers").session(owner).param("month",month))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].name").value("Test Guest"));
        mvc.perform(get("/api/v1/team/reports/employees").session(owner).param("month",month))
            .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.login=='shop_test')].net").value(org.hamcrest.Matchers.contains(85000)));
    }

}
