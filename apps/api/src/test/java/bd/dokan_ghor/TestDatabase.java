package bd.dokan_ghor;

import java.util.UUID;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.testcontainers.containers.PostgreSQLContainer;

final class TestDatabase {
    static void configure(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.hikari.maximum-pool-size", () -> "4");
        String port = System.getenv("DG_TEST_PORT");
        if (port == null) {
            var pg = new PostgreSQLContainer<>("postgres:17-alpine");
            pg.start();
            registry.add("spring.datasource.url", pg::getJdbcUrl);
            registry.add("spring.datasource.username", pg::getUsername);
            registry.add("spring.datasource.password", pg::getPassword);
            return;
        }
        // Only the explicitly selected local test cluster. One fresh schema per context.
        String schema = "dg_test_" + UUID.randomUUID().toString().replace("-", "");
        String url = "jdbc:postgresql://127.0.0.1:" + Integer.parseInt(port)
                + "/postgres?currentSchema=" + schema;
        registry.add("spring.datasource.url", () -> url);
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> System.getenv("DG_TEST_PASSWORD"));
        registry.add("spring.flyway.schemas", () -> schema);
    }
}
