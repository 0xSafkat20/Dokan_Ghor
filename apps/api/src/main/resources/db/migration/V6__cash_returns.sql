-- A physical unit can be sold again only after the earlier line was refunded.
ALTER TABLE sale_items DROP CONSTRAINT sale_items_pkey;
ALTER TABLE sale_items ADD PRIMARY KEY (sale_id,token);
ALTER TABLE sale_items
    ADD COLUMN refund_id uuid UNIQUE,
    ADD COLUMN returned_at timestamptz,
    ADD COLUMN returned_by text REFERENCES shop_users(login),
    ADD COLUMN disposition text CHECK(disposition IN ('AVAILABLE','DAMAGED')),
    ADD COLUMN reason varchar(200),
    ADD CONSTRAINT complete_return CHECK (
        num_nonnulls(refund_id,returned_at,returned_by,disposition,reason) IN (0,5)
    );
CREATE UNIQUE INDEX current_sale_per_unit ON sale_items(token) WHERE refund_id IS NULL;
CREATE INDEX returns_by_date ON sale_items(returned_at) WHERE refund_id IS NOT NULL;

ALTER TABLE movements DROP CONSTRAINT movements_check;
ALTER TABLE movements ADD COLUMN refund_id uuid UNIQUE REFERENCES sale_items(refund_id);
ALTER TABLE movements ADD COLUMN bucket text NOT NULL DEFAULT 'AVAILABLE'
    CHECK(bucket IN ('AVAILABLE','DAMAGED'));
ALTER TABLE movements ADD CONSTRAINT movement_source CHECK (
    num_nonnulls(event_id,sale_id,refund_id)=1
    AND delta=CASE WHEN sale_id IS NULL THEN 1 ELSE -1 END
    AND (refund_id IS NOT NULL OR bucket='AVAILABLE')
);

CREATE TABLE cash_counts (
    id uuid PRIMARY KEY,
    business_day date NOT NULL,
    counted_by text NOT NULL REFERENCES shop_users(login),
    opening bigint NOT NULL CHECK(opening>=0),
    net_cash bigint NOT NULL,
    counted bigint NOT NULL CHECK(counted>=0),
    counted_at timestamptz NOT NULL DEFAULT now()
);
