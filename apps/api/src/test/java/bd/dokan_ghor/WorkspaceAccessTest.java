package bd.dokan_ghor;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Exercise the actual login, security filters and session response with synthetic accounts.
@WebMvcTest(LoginPage.class)
class WorkspaceAccessTest {
    @Autowired MockMvc mvc;
    @MockitoBean Accounts accounts;
    @TestConfiguration
    static class TestLogin {
        @Bean DaoAuthenticationProvider provider(Accounts accounts) {
            return new DaoAuthenticationProvider(accounts);
        }
    }

    private MockHttpSession signIn(ShopUser user) throws Exception {
        when(accounts.loadUserByUsername(user.getUsername())).thenReturn(user);
        when(accounts.current(user)).thenReturn(true);
        return (MockHttpSession) mvc.perform(formLogin().user(user.getUsername()).password("test-only"))
            .andExpect(redirectedUrl("/")).andReturn().getRequest().getSession(false);
    }

    @Test void adminAndPublicPages() throws Exception {
        mvc.perform(get("/store")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/session")).andExpect(status().isUnauthorized());
        var session=signIn(new ShopUser("owner","{noop}test-only","ADMIN",true,true,false,false,1));
        mvc.perform(get("/api/v1/session").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.admin").value(true)).andExpect(jsonPath("$.sell").value(true))
            .andExpect(jsonPath("$.orders").value(true)).andExpect(jsonPath("$.print").value(true));
    }

    @Test void employeePermissionsAndRevocation() throws Exception {
        var seller=new ShopUser("seller","{noop}test-only","STAFF",true,false,true,true,1);
        var session=signIn(seller);
        mvc.perform(get("/api/v1/session").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.admin").value(false)).andExpect(jsonPath("$.sell").value(true))
            .andExpect(jsonPath("$.orders").value(true)).andExpect(jsonPath("$.print").value(false));
        for(String path : new String[]{"team","analytics","prices/TEST","receipts/purchases","returns/today","customers/1/sales"})
            mvc.perform(get("/api/v1/"+path).session(session)).andExpect(status().isForbidden());
        when(accounts.current(seller)).thenReturn(false);
        mvc.perform(get("/api/v1/session").session(session)).andExpect(status().isUnauthorized());
    }

    @Test void orderHandlingRequiresSalesPermission() throws Exception {
        var session=signIn(new ShopUser("viewer","{noop}test-only","STAFF",true,false,false,true,1));
        mvc.perform(get("/api/v1/session").session(session)).andExpect(status().isOk())
            .andExpect(jsonPath("$.sell").value(false)).andExpect(jsonPath("$.orders").value(false));
        mvc.perform(get("/api/v1/orders").session(session)).andExpect(status().isForbidden());
    }
}
