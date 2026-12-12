CREATE TABLE customers (
    id uuid PRIMARY KEY,
    name varchar(100) NOT NULL CHECK (length(trim(name)) > 0),
    phone varchar(14) NOT NULL CHECK (phone ~ '^[+]8801[3-9][0-9]{8}$'),
    created_by text NOT NULL REFERENCES shop_users(login),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX customers_identity ON customers(phone,lower(name));
ALTER TABLE cash_sales ADD COLUMN customer_id uuid REFERENCES customers;
ALTER TABLE cash_sales ADD COLUMN customer_name varchar(100);
ALTER TABLE cash_sales ADD CONSTRAINT sale_customer_pair
    CHECK ((customer_id IS NULL) = (customer_name IS NULL));
CREATE INDEX sales_customer_time ON cash_sales(customer_id,sold_at DESC);
