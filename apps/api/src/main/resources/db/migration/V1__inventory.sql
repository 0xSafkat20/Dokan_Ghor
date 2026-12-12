CREATE TABLE variants (
  sku varchar(40) PRIMARY KEY,
  name varchar(120) NOT NULL,
  category varchar(60) NOT NULL,
  price bigint NOT NULL CHECK(price > 0),
  reorder_level integer NOT NULL CHECK(reorder_level >= 0)
);
CREATE TABLE receipts (
  id uuid PRIMARY KEY,
  sku varchar(40) NOT NULL REFERENCES variants,
  supplier varchar(120) NOT NULL,
  invoice varchar(80) NOT NULL,
  received date NOT NULL,
  notes varchar(500) NOT NULL,
  cost bigint NOT NULL CHECK(cost >= 0),
  qty integer NOT NULL CHECK(qty BETWEEN 1 AND 500),
  entered_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (supplier,invoice,sku)
);
CREATE TABLE units (
  token uuid PRIMARY KEY,
  receipt_id uuid NOT NULL REFERENCES receipts,
  code bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  status text NOT NULL DEFAULT 'AVAILABLE' CHECK(status IN ('AVAILABLE','SOLD','DAMAGED'))
);
CREATE INDEX units_receipt ON units(receipt_id);
CREATE INDEX receipts_sku ON receipts(sku);
CREATE TABLE movements (
  unit_token uuid REFERENCES units,
  event_id uuid REFERENCES receipts,
  delta smallint NOT NULL CHECK(delta IN (-1,1)),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(unit_token,event_id)
);
