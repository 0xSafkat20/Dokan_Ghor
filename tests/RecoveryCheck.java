import java.sql.*;
import java.security.MessageDigest;
import java.util.*;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;

// Run against the stopped application's isolated pilot cluster. No customer data is printed.
class RecoveryCheck {
    public static void main(String[] args) throws Exception {
        if (args.length == 1 && args[0].equals("photo")) {
            var out = new java.io.ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(16, 16, BufferedImage.TYPE_INT_RGB), "jpeg", out);
            System.out.print(Base64.getEncoder().encodeToString(out.toByteArray()));
            return;
        }
        int port = Integer.parseInt(System.getenv("PGPORT"));
        try (var db = DriverManager.getConnection("jdbc:postgresql://127.0.0.1:"+port+"/dokan_pilot",
                "dokan_app", System.getenv("SPRING_DATASOURCE_PASSWORD"))) {
            db.setReadOnly(true);
            db.setTransactionIsolation(Connection.TRANSACTION_REPEATABLE_READ);
            db.setAutoCommit(false);
            try (var q = db.createStatement()) {
                q.execute("SET LOCAL TIME ZONE 'UTC'");
                var names = new TreeMap<String,String>();
                try (var rows = q.executeQuery("""
                    SELECT relname,relkind FROM pg_class WHERE relnamespace='public'::regnamespace
                    AND relkind IN ('r','S')
                    """)) {
                    while(rows.next()) names.put(rows.getString(1),rows.getString(2));
                }
                for (var entry : names.entrySet()) {
                    String name=entry.getKey();
                    String table="public."+q.enquoteIdentifier(name,true);
                    String fields=entry.getValue().equals("S")?"last_value,is_called":"*";
                    var hash=MessageDigest.getInstance("SHA-256");
                    long count=0;
                    q.setFetchSize(256);
                    try (var rows=q.executeQuery("SELECT sha256(convert_to(to_jsonb(t)::text,'UTF8')) AS digest FROM (SELECT "
                            +fields+" FROM "+table+") t ORDER BY digest")) {
                        while(rows.next()) { hash.update(rows.getBytes(1)); count++; }
                    }
                    System.out.println(name+" "+count+" "+HexFormat.of().formatHex(hash.digest()));
                }
                try (var r=q.executeQuery("""
                    SELECT (SELECT count(*) FROM units WHERE status='AVAILABLE' AND reserved_for IS NULL),
                      (SELECT count(*) FROM units WHERE status='SOLD'),
                      (SELECT count(*) FROM units u JOIN web_orders o ON u.reserved_for=o.id WHERE o.state='CONFIRMED'),
                      (SELECT count(*) FROM customers), (SELECT count(*) FROM cash_sales),
                      (SELECT sum(total) FROM cash_sales), (SELECT sum(delivery) FROM cash_sales),
                      (SELECT sum(price) FROM sale_items WHERE returned_at IS NOT NULL),
                      (SELECT sum(e.amount) FROM staff_months m JOIN operating_expenses e ON m.expense_id=e.id WHERE m.paid_at IS NOT NULL AND e.amount=m.salary+m.paid_commission+m.bonus-m.deduction-m.advance),
                      (SELECT sum(counted) FROM drawer_days WHERE closed_at IS NOT NULL),
                      (SELECT count(*) FROM variants WHERE octet_length(photo)>0)
                    """)) {
                    r.next();
                    long[] expected={1,1,1,2,2,175000,5000,85000,92000,145025,1};
                    for(int i=0;i<expected.length;i++)
                        if(r.getLong(i+1)!=expected[i])throw new AssertionError("Fixture column "+(i+1)+" was "+r.getString(i+1));
                }
            }
            db.rollback();
        }
    }
}
