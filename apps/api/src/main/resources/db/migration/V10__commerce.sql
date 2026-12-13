CREATE TABLE employees (
 login text PRIMARY KEY REFERENCES shop_users(login),
 employee_id bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 full_name varchar(120) NOT NULL, phone varchar(14), address varchar(300) NOT NULL DEFAULT '',
 email varchar(160) NOT NULL DEFAULT '', designation varchar(80) NOT NULL DEFAULT '',
 joined date, revision bigint NOT NULL DEFAULT 0
);
INSERT INTO employees(login,full_name) SELECT login,login FROM shop_users WHERE role='STAFF';
CREATE INDEX customers_created ON customers(created_at);
CREATE INDEX sales_cashier_date ON cash_sales(cashier,sold_at);

ALTER TABLE variants ADD COLUMN published boolean NOT NULL DEFAULT false;
CREATE TABLE web_orders (
 id uuid PRIMARY KEY, buyer varchar(100) NOT NULL, phone varchar(14) NOT NULL,
 address varchar(300) NOT NULL, placed_at timestamptz NOT NULL DEFAULT now(),
 state text NOT NULL DEFAULT 'NEW' CHECK(state IN ('NEW','CONFIRMED','PAID','CANCELLED')),
 assigned text REFERENCES shop_users(login), sale_id uuid UNIQUE REFERENCES cash_sales(id),
 CHECK ((state='PAID')=(sale_id IS NOT NULL))
);
CREATE TABLE web_lines (
 order_id uuid REFERENCES web_orders,sku text REFERENCES variants,
 qty integer NOT NULL CHECK(qty BETWEEN 1 AND 100),price bigint NOT NULL CHECK(price>0),
 PRIMARY KEY(order_id,sku)
);
CREATE INDEX order_queue ON web_orders(state,placed_at);
CREATE TABLE web_events (
 order_id uuid REFERENCES web_orders, actor text REFERENCES shop_users,
 action text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now()
);
