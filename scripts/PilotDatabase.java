import java.sql.DriverManager;
import java.nio.charset.StandardCharsets;

// Minimal distributions may have the server without psql.
class PilotDatabase {
    public static void main(String[] args) throws Exception {
        String url = "jdbc:postgresql://127.0.0.1:" + System.getenv("PGPORT") + "/" + System.getenv("PGDATABASE");
        try (var db = DriverManager.getConnection(url, "postgres", System.getenv("PGPASSWORD"));
             var statement = db.createStatement()) {
            String sql = new String(System.in.readAllBytes(), StandardCharsets.UTF_8).trim();
            if (statement.execute(sql)) {
                try (var rows = statement.getResultSet()) {
                    if (rows.next()) System.out.print(rows.getString(1));
                }
            }
        }
    }
}
