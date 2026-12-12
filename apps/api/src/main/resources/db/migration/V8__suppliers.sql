CREATE TABLE suppliers (
 name varchar(120) PRIMARY KEY, phone varchar(32) NOT NULL DEFAULT '',
 address varchar(240) NOT NULL DEFAULT '', revision bigint NOT NULL DEFAULT 0
);
INSERT INTO suppliers(name) SELECT DISTINCT supplier FROM receipts;
ALTER TABLE receipts ADD FOREIGN KEY(supplier) REFERENCES suppliers(name);
CREATE TABLE supplier_entries (
 id uuid PRIMARY KEY, supplier varchar(120) NOT NULL REFERENCES suppliers,
 reference varchar(120) NOT NULL, amount bigint NOT NULL CHECK(amount>=0),
 token uuid UNIQUE REFERENCES units, actor text NOT NULL REFERENCES shop_users,
 posted timestamptz NOT NULL DEFAULT now(),
 UNIQUE(supplier,reference)
);
ALTER TABLE units DROP CONSTRAINT units_status_check;
ALTER TABLE units ADD CHECK(status IN ('AVAILABLE','DAMAGED','SOLD','SUPPLIER_RETURN'));
ALTER TABLE movements ADD COLUMN supplier_entry uuid UNIQUE REFERENCES supplier_entries;
ALTER TABLE movements DROP CONSTRAINT movement_source;
ALTER TABLE movements ADD CONSTRAINT movement_source CHECK (
 num_nonnulls(event_id,sale_id,refund_id,supplier_entry)=1
 AND delta=CASE WHEN sale_id IS NULL AND supplier_entry IS NULL THEN 1 ELSE -1 END
 AND (refund_id IS NOT NULL OR bucket='AVAILABLE'));
CREATE TABLE expense_voids (
 expense_id uuid PRIMARY KEY REFERENCES operating_expenses,
 actor text NOT NULL REFERENCES shop_users, reason varchar(200) NOT NULL,
 posted timestamptz NOT NULL DEFAULT now()
);
