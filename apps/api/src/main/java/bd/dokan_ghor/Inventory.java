package bd.dokan_ghor;

import java.time.*;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

record Receipt(
    @NotNull UUID id,
    @NotBlank @Pattern(regexp="[A-Z0-9_-]{1,40}") String sku,
    @NotBlank @Size(max=120) String name,
    @NotBlank @Size(max=60) String category,
    @Min(1) @Max(99999999999L) long price,
    @Min(0) @Max(99999999999L) long cost,
    @Min(0) @Max(1000000) int reorder,
    @Min(1) @Max(500) int qty,
    @NotBlank @Size(max=120) String supplier,
    @NotBlank @Size(max=80) String invoice,
    @NotNull LocalDate received,
    @NotNull @Size(max=500) String notes,
    @Size(max=24) String size, @Size(max=48) String colour,
    @PositiveOrZero @Max(99999999999L) Long profit, @PositiveOrZero Long revision
) {}

@Service
class Receiving {
    private final JdbcTemplate db;


    private final Pricing pricing;
    Receiving(JdbcTemplate db, Pricing pricing) {
        this.pricing=pricing;
        this.db=db;

    }

    @Transactional
    public void post(Receipt r, String actor) {
        if (r.received().isAfter(LocalDate.now(ZoneId.of("Asia/Dhaka"))))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);

        long price=r.profit()==null?r.price():r.cost()+r.profit();
        if(price<1 || price>99999999999L || price!=r.price())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String size=Objects.requireNonNullElse(r.size(),"").strip();
        String colour=Objects.requireNonNullElse(r.colour(),"").strip();
        int created=db.update("""
            INSERT INTO variants(sku,name,category,price,reorder_level,garment_size,colour)
            VALUES(?,?,?,?,?,?,?) ON CONFLICT (sku) DO NOTHING
            """,r.sku(),r.name(),r.category(),price,r.reorder(),size,colour);
        var current=db.queryForMap("SELECT name,category,reorder_level,garment_size,colour,revision,price FROM variants WHERE sku=? FOR UPDATE",r.sku());
        if((r.size()!=null&&!size.equals(current.get("garment_size"))) ||
           (r.colour()!=null&&!colour.equals(current.get("colour"))))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        if(created==0 && r.profit()!=null){
            if(!Objects.equals(current.get("revision"),r.revision()))
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            if(!current.get("price").equals(price))
                pricing.update(r.sku(),new Change(r.revision(),price,"Fixed profit on receipt "+r.id()),()->actor);
        }
        db.update("INSERT INTO suppliers(name) VALUES(?) ON CONFLICT DO NOTHING",r.supplier().strip());
        if (!r.name().equals(current.get("name")) || !r.category().equals(current.get("category")) ||
            (r.profit()==null&&!current.get("price").equals(price)) || !current.get("reorder_level").equals(r.reorder()))
            throw new ResponseStatusException(HttpStatus.CONFLICT);

        db.update("""
            INSERT INTO receipts(id,sku,supplier,invoice,received,notes,cost,qty,entered_by)
            VALUES(?,?,?,?,?,?,?,?,?)
            """,r.id(),r.sku(),r.supplier().strip(),r.invoice().strip(),
                r.received(),r.notes(),r.cost(),r.qty(),actor);
        db.update("""
            WITH added AS (
                INSERT INTO units(token,receipt_id)
                SELECT gen_random_uuid(), ? FROM generate_series(1,?)
                RETURNING token,receipt_id
            )
            INSERT INTO movements(unit_token,event_id,delta)
            SELECT token,receipt_id,1 FROM added
            """,r.id(),r.qty());
    }
}

@RestController
@RequestMapping("/api/v1")
class Inventory {
    private final JdbcTemplate db;
    private final Receiving receiving;
    Inventory(JdbcTemplate db, Receiving receiving) {
        this.db=db;
        this.receiving=receiving;
    }

    @GetMapping("/stock")
    List<Map<String,Object>> stock() {
        return db.queryForList("""
            SELECT v.sku,v.name,v.category,v.garment_size AS size,v.colour,v.photo IS NOT NULL AS photographed,v.price,v.revision,v.published,v.reorder_level AS reorder,
                count(u.token) FILTER (WHERE u.status='AVAILABLE' AND u.reserved_for IS NULL) AS qty,
                count(u.token) FILTER (WHERE u.reserved_for IS NOT NULL) AS held,
                count(u.token) FILTER (WHERE u.status='AVAILABLE') AS owned
            FROM variants v JOIN receipts r USING(sku)
            JOIN units u ON u.receipt_id=r.id GROUP BY v.sku ORDER BY v.name
            """);
    }

    @GetMapping("/units")
    List<Map<String,Object>> units(@RequestParam(required=false) String sku,
                                  @RequestParam(required=false) String code) {
        String query="""
            SELECT u.last_print_revision,v.revision,u.token,u.code,CASE WHEN u.reserved_for IS NULL THEN u.status ELSE 'RESERVED' END AS status,v.sku,v.name,v.category,v.price,
                r.received,r.id AS receipt,v.garment_size AS size,v.colour
            FROM units u JOIN receipts r ON r.id=u.receipt_id
            JOIN variants v ON v.sku=r.sku
            """;
        if (code!=null) {
            if (code.matches("[0-9]{1,18}"))
                return db.queryForList(query+" WHERE u.code=?",Long.parseLong(code));
            if (code.matches("(?i)[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}"))
                return db.queryForList(query+" WHERE u.token=?",UUID.fromString(code));
        } else if (sku!=null)
            return db.queryForList(query+" WHERE v.sku=? AND u.status='AVAILABLE' AND u.reserved_for IS NULL ORDER BY u.code DESC",sku);
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    @PostMapping("/receipts")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String,UUID> receive(@Valid @RequestBody Receipt receipt, java.security.Principal actor) {
        receiving.post(receipt,actor.getName());
        return Map.of("id",receipt.id());
    }

    @GetMapping("/receipts/purchases")
    List<Map<String,Object>> purchases(@RequestParam(defaultValue="") String q,
                                      @RequestParam(defaultValue="0") int page) {
        if(page<0 || q.length()>120) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        // Page whole invoices so a multi-SKU delivery never loses lines at a page boundary.
        return db.queryForList("""
            WITH invoices AS (
                SELECT supplier,invoice,max(received) AS latest
                FROM receipts
                WHERE strpos(lower(supplier),lower(?))>0 OR strpos(lower(invoice),lower(?))>0
                GROUP BY supplier,invoice
                ORDER BY latest DESC,supplier,invoice LIMIT 26 OFFSET ?
            )
            SELECT r.supplier,r.invoice,r.received,r.sku,v.name,r.qty,r.cost
            FROM invoices i JOIN receipts r USING(supplier,invoice)
            JOIN variants v ON v.sku=r.sku
            ORDER BY i.latest DESC,r.supplier,r.invoice,r.sku
            """,q.strip(),q.strip(),25L*page);
    }

    @GetMapping("/receipts")
    List<Map<String,Object>> history(@RequestParam String sku) {
        return db.queryForList("SELECT * FROM receipts WHERE sku=? ORDER BY created_at DESC",sku);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void conflict() {}
}
