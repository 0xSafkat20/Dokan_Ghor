CREATE TABLE cash_sales (
    id uuid PRIMARY KEY,
    number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    cashier text NOT NULL REFERENCES shop_users(login),
    sold_at timestamptz NOT NULL DEFAULT now(),
    total bigint NOT NULL CHECK(total>0),
    tendered bigint NOT NULL CHECK(tendered>=total),
    payload text NOT NULL
);
CREATE TABLE sale_items (
    sale_id uuid NOT NULL REFERENCES cash_sales,
    token uuid PRIMARY KEY REFERENCES units,
    code bigint NOT NULL,
    sku text NOT NULL,
    name text NOT NULL,
    price bigint NOT NULL CHECK(price>0),
    cost bigint NOT NULL CHECK(cost>=0)
);
CREATE INDEX sale_items_sale ON sale_items(sale_id);
ALTER TABLE movements DROP CONSTRAINT movements_pkey;
ALTER TABLE movements ALTER COLUMN event_id DROP NOT NULL;
ALTER TABLE movements ADD COLUMN sale_id uuid REFERENCES cash_sales;
ALTER TABLE movements ADD COLUMN movement_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY;
CREATE UNIQUE INDEX movement_receipt ON movements(unit_token,event_id);
CREATE UNIQUE INDEX movement_sale ON movements(unit_token,sale_id);
ALTER TABLE movements ADD CHECK (
 (event_id IS NOT NULL AND sale_id IS NULL AND delta=1) OR
 (event_id IS NULL AND sale_id IS NOT NULL AND delta=-1)
);
