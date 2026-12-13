# Dokan_Ghor database reference
[Master plan](../Dokan_Ghor_PLAN.md) · [Migration SQL](../apps/api/src/main/resources/db/migration)
Generated from 15 migrations in an empty PGlite database. 26 application tables, 196 columns and 47 foreign keys. Flyway metadata and shop data are excluded.

## Reading the charts

Arrows go from a referencing column to its target. Each arrow is a declared foreign key. See the dictionary for nullability, uniqueness and checks. Shared tables recur across charts. A text label such as entered_by is not a foreign key unless listed.

### Supply, labels and movements


~~~mermaid
flowchart TD
  movements -->|"event_id → id"| receipts
  movements -->|"refund_id → refund_id"| sale_items
  movements -->|"sale_id → id"| cash_sales
  movements -->|"supplier_entry → id"| supplier_entries
  movements -->|"unit_token → token"| units
  price_history -->|"sku → sku"| variants
  print_items -->|"job_id → id"| print_jobs
  print_items -->|"token → token"| units
  print_jobs -->|"sku → sku"| variants
  receipts -->|"sku → sku"| variants
  receipts -->|"supplier → name"| suppliers
  supplier_entries -->|"actor → login"| shop_users
  supplier_entries -->|"supplier → name"| suppliers
  supplier_entries -->|"token → token"| units
  units -->|"receipt_id → id"| receipts
~~~


### Checkout, customers and returns


~~~mermaid
flowchart TD
  cash_counts -->|"counted_by → login"| shop_users
  cash_sales -->|"cashier → login"| shop_users
  cash_sales -->|"customer_id → id"| customers
  customers -->|"created_by → login"| shop_users
  drawer_days -->|"closed_by → login"| shop_users
  drawer_days -->|"opened_by → login"| shop_users
  exchanges -->|"actor → login"| shop_users
  exchanges -->|"refund_id → refund_id"| sale_items
  exchanges -->|"replacement → id"| cash_sales
  sale_items -->|"returned_by → login"| shop_users
  sale_items -->|"sale_id → id"| cash_sales
  sale_items -->|"token → token"| units
~~~


### Storefront and allocation


~~~mermaid
flowchart TD
  units -->|"reserved_for → id"| web_orders
  web_events -->|"actor → login"| shop_users
  web_events -->|"order_id → id"| web_orders
  web_lines -->|"order_id → id"| web_orders
  web_lines -->|"sku → sku"| variants
  web_orders -->|"assigned → login"| shop_users
  web_orders -->|"sale_id → id"| cash_sales
~~~


### Identity and personnel


~~~mermaid
flowchart TD
  account_events -->|"actor → login"| shop_users
  account_events -->|"subject → login"| shop_users
  attendance -->|"login → login"| employees
  attendance -->|"recorded_by → login"| shop_users
  employees -->|"login → login"| shop_users
  leave_requests -->|"decided_by → login"| shop_users
  leave_requests -->|"login → login"| employees
~~~


### Payroll and expenses


~~~mermaid
flowchart TD
  expense_voids -->|"actor → login"| shop_users
  expense_voids -->|"expense_id → id"| operating_expenses
  operating_expenses -->|"recorded_by → login"| shop_users
  staff_months -->|"expense_id → id"| operating_expenses
  staff_months -->|"login → login"| employees
  staff_months -->|"paid_by → login"| shop_users
~~~


## Migration order

- [V1__inventory.sql](../apps/api/src/main/resources/db/migration/V1__inventory.sql)
- [V2__pricing.sql](../apps/api/src/main/resources/db/migration/V2__pricing.sql)
- [V3__accounts.sql](../apps/api/src/main/resources/db/migration/V3__accounts.sql)
- [V4__cash_checkout.sql](../apps/api/src/main/resources/db/migration/V4__cash_checkout.sql)
- [V5__customers.sql](../apps/api/src/main/resources/db/migration/V5__customers.sql)
- [V6__cash_returns.sql](../apps/api/src/main/resources/db/migration/V6__cash_returns.sql)
- [V7__reports.sql](../apps/api/src/main/resources/db/migration/V7__reports.sql)
- [V8__suppliers.sql](../apps/api/src/main/resources/db/migration/V8__suppliers.sql)
- [V9__drawer.sql](../apps/api/src/main/resources/db/migration/V9__drawer.sql)
- [V10__commerce.sql](../apps/api/src/main/resources/db/migration/V10__commerce.sql)
- [V11__staff_access.sql](../apps/api/src/main/resources/db/migration/V11__staff_access.sql)
- [V12__sales_and_team.sql](../apps/api/src/main/resources/db/migration/V12__sales_and_team.sql)
- [V13__workforce.sql](../apps/api/src/main/resources/db/migration/V13__workforce.sql)
- [V14__order_reservations.sql](../apps/api/src/main/resources/db/migration/V14__order_reservations.sql)
- [V15__clothing_and_payroll.sql](../apps/api/src/main/resources/db/migration/V15__clothing_and_payroll.sql)
V14 also defines reserve_web_units and attempts allocation for older confirmations in placement order. The SQL is authoritative for function bodies and data migrations.

## Dictionary

[account_events](#account_events) · [attendance](#attendance) · [cash_counts](#cash_counts) · [cash_sales](#cash_sales) · [customers](#customers) · [drawer_days](#drawer_days) · [employees](#employees) · [exchanges](#exchanges) · [expense_voids](#expense_voids) · [leave_requests](#leave_requests) · [movements](#movements) · [operating_expenses](#operating_expenses) · [price_history](#price_history) · [print_items](#print_items) · [print_jobs](#print_jobs) · [receipts](#receipts) · [sale_items](#sale_items) · [shop_users](#shop_users) · [staff_months](#staff_months) · [supplier_entries](#supplier_entries) · [suppliers](#suppliers) · [units](#units) · [variants](#variants) · [web_events](#web_events) · [web_lines](#web_lines) · [web_orders](#web_orders)

### account_events

| Column | Type | Required | Default |
|---|---|---|---|
| id | bigint | Yes | Identity |
| actor | character varying(32) | Yes | — |
| subject | character varying(32) | Yes | — |
| action | text | Yes | — |
| occurred_at | timestamp with time zone | Yes | now() |

~~~sql
FOREIGN KEY (actor) REFERENCES shop_users(login)
FOREIGN KEY (subject) REFERENCES shop_users(login)
PRIMARY KEY (id)
CREATE UNIQUE INDEX account_events_pkey ON public.account_events USING btree (id)
~~~


### attendance

| Column | Type | Required | Default |
|---|---|---|---|
| login | text | Yes | — |
| day | date | Yes | — |
| status | text | Yes | — |
| recorded_by | text | Yes | — |
| recorded_at | timestamp with time zone | Yes | now() |
| clock_in | timestamp with time zone | No | — |
| clock_out | timestamp with time zone | No | — |
| late | boolean | Yes | false |

~~~sql
CHECK ((status = ANY (ARRAY['Present'::text, 'Absent'::text, 'Leave'::text, 'Off'::text])))
FOREIGN KEY (login) REFERENCES employees(login)
FOREIGN KEY (recorded_by) REFERENCES shop_users(login)
PRIMARY KEY (login, day)
CREATE INDEX attendance_day ON public.attendance USING btree (day)
CREATE UNIQUE INDEX attendance_pkey ON public.attendance USING btree (login, day)
CREATE UNIQUE INDEX one_open_shift ON public.attendance USING btree (login) WHERE ((clock_in IS NOT NULL) AND (clock_out IS NULL))
~~~


### cash_counts

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| business_day | date | Yes | — |
| counted_by | text | Yes | — |
| opening | bigint | Yes | — |
| net_cash | bigint | Yes | — |
| counted | bigint | Yes | — |
| counted_at | timestamp with time zone | Yes | now() |

~~~sql
CHECK ((counted >= 0))
CHECK ((opening >= 0))
FOREIGN KEY (counted_by) REFERENCES shop_users(login)
PRIMARY KEY (id)
CREATE UNIQUE INDEX cash_counts_pkey ON public.cash_counts USING btree (id)
~~~


### cash_sales

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| number | bigint | Yes | Identity |
| cashier | text | Yes | — |
| sold_at | timestamp with time zone | Yes | now() |
| total | bigint | Yes | — |
| tendered | bigint | Yes | — |
| payload | text | Yes | — |
| customer_id | uuid | No | — |
| customer_name | character varying(100) | No | — |
| source | character varying(20) | Yes | 'Shop'::character varying |
| delivery | bigint | Yes | 0 |
| notes | character varying(300) | Yes | ''::character varying |

~~~sql
CHECK (((customer_id IS NULL) = (customer_name IS NULL)))
CHECK ((delivery >= 0))
CHECK ((tendered >= (total + delivery)))
CHECK ((tendered >= total))
CHECK ((total > 0))
FOREIGN KEY (cashier) REFERENCES shop_users(login)
FOREIGN KEY (customer_id) REFERENCES customers(id)
PRIMARY KEY (id)
UNIQUE (number)
CREATE INDEX cash_sales_time ON public.cash_sales USING btree (sold_at)
CREATE INDEX sales_cashier_date ON public.cash_sales USING btree (cashier, sold_at)
CREATE INDEX sales_customer_time ON public.cash_sales USING btree (customer_id, sold_at DESC)
CREATE UNIQUE INDEX cash_sales_number_key ON public.cash_sales USING btree (number)
CREATE UNIQUE INDEX cash_sales_pkey ON public.cash_sales USING btree (id)
~~~


### customers

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| name | character varying(100) | Yes | — |
| phone | character varying(14) | Yes | — |
| created_by | text | Yes | — |
| created_at | timestamp with time zone | Yes | now() |
| address | character varying(300) | Yes | ''::character varying |
| email | character varying(160) | Yes | ''::character varying |
| revision | bigint | Yes | 0 |

~~~sql
CHECK (((phone)::text ~ '^[+]8801[3-9][0-9]{8}$'::text))
CHECK ((length(TRIM(BOTH FROM name)) > 0))
FOREIGN KEY (created_by) REFERENCES shop_users(login)
PRIMARY KEY (id)
CREATE INDEX customers_created ON public.customers USING btree (created_at)
CREATE UNIQUE INDEX customers_identity ON public.customers USING btree (phone, lower((name)::text))
CREATE UNIQUE INDEX customers_pkey ON public.customers USING btree (id)
~~~


### drawer_days

| Column | Type | Required | Default |
|---|---|---|---|
| day | date | Yes | — |
| opening | bigint | Yes | — |
| opened_by | text | Yes | — |
| opened_at | timestamp with time zone | Yes | now() |
| closed_by | text | No | — |
| closed_at | timestamp with time zone | No | — |
| counted | bigint | No | — |
| net | bigint | No | — |

~~~sql
CHECK ((counted >= 0))
CHECK ((num_nonnulls(closed_by, closed_at, counted, net) = ANY (ARRAY[0, 4])))
CHECK ((opening >= 0))
FOREIGN KEY (closed_by) REFERENCES shop_users(login)
FOREIGN KEY (opened_by) REFERENCES shop_users(login)
PRIMARY KEY (day)
CREATE UNIQUE INDEX drawer_days_pkey ON public.drawer_days USING btree (day)
CREATE UNIQUE INDEX one_open_drawer ON public.drawer_days USING btree ((true)) WHERE (closed_at IS NULL)
~~~


### employees

| Column | Type | Required | Default |
|---|---|---|---|
| login | text | Yes | — |
| employee_id | bigint | Yes | Identity |
| full_name | character varying(120) | Yes | — |
| phone | character varying(14) | No | — |
| address | character varying(300) | Yes | ''::character varying |
| email | character varying(160) | Yes | ''::character varying |
| designation | character varying(80) | Yes | ''::character varying |
| joined | date | No | — |
| revision | bigint | Yes | 0 |
| photo | text | No | — |
| emergency | character varying(120) | Yes | ''::character varying |
| shift_start | time without time zone | No | — |

~~~sql
FOREIGN KEY (login) REFERENCES shop_users(login)
PRIMARY KEY (login)
UNIQUE (employee_id)
CREATE UNIQUE INDEX employees_employee_id_key ON public.employees USING btree (employee_id)
CREATE UNIQUE INDEX employees_pkey ON public.employees USING btree (login)
~~~


### exchanges

| Column | Type | Required | Default |
|---|---|---|---|
| refund_id | uuid | Yes | — |
| replacement | uuid | Yes | — |
| actor | text | Yes | — |
| posted | timestamp with time zone | Yes | now() |

~~~sql
FOREIGN KEY (actor) REFERENCES shop_users(login)
FOREIGN KEY (refund_id) REFERENCES sale_items(refund_id)
FOREIGN KEY (replacement) REFERENCES cash_sales(id)
PRIMARY KEY (refund_id)
UNIQUE (replacement)
CREATE UNIQUE INDEX exchanges_pkey ON public.exchanges USING btree (refund_id)
CREATE UNIQUE INDEX exchanges_replacement_key ON public.exchanges USING btree (replacement)
~~~


### expense_voids

| Column | Type | Required | Default |
|---|---|---|---|
| expense_id | uuid | Yes | — |
| actor | text | Yes | — |
| reason | character varying(200) | Yes | — |
| posted | timestamp with time zone | Yes | now() |

~~~sql
FOREIGN KEY (actor) REFERENCES shop_users(login)
FOREIGN KEY (expense_id) REFERENCES operating_expenses(id)
PRIMARY KEY (expense_id)
CREATE UNIQUE INDEX expense_voids_pkey ON public.expense_voids USING btree (expense_id)
~~~


### leave_requests

| Column | Type | Required | Default |
|---|---|---|---|
| id | bigint | Yes | Identity |
| login | text | Yes | — |
| starts | date | Yes | — |
| ends | date | Yes | — |
| reason | character varying(300) | Yes | — |
| state | text | Yes | 'Pending'::text |
| decided_by | text | No | — |
| decided_at | timestamp with time zone | No | — |

~~~sql
CHECK (((ends >= starts) AND ((ends - starts) <= 365)))
CHECK ((state = ANY (ARRAY['Pending'::text, 'Approved'::text, 'Declined'::text])))
FOREIGN KEY (decided_by) REFERENCES shop_users(login)
FOREIGN KEY (login) REFERENCES employees(login)
PRIMARY KEY (id)
CREATE INDEX leave_by_login ON public.leave_requests USING btree (login, starts, ends)
CREATE UNIQUE INDEX leave_requests_pkey ON public.leave_requests USING btree (id)
~~~


### movements

| Column | Type | Required | Default |
|---|---|---|---|
| unit_token | uuid | Yes | — |
| event_id | uuid | No | — |
| delta | smallint | Yes | — |
| occurred_at | timestamp with time zone | Yes | now() |
| sale_id | uuid | No | — |
| movement_id | bigint | Yes | Identity |
| refund_id | uuid | No | — |
| bucket | text | Yes | 'AVAILABLE'::text |
| supplier_entry | uuid | No | — |

~~~sql
CHECK (((num_nonnulls(event_id, sale_id, refund_id, supplier_entry) = 1) AND (delta =
CASE
    WHEN ((sale_id IS NULL) AND (supplier_entry IS NULL)) THEN 1
    ELSE '-1'::integer
END) AND ((refund_id IS NOT NULL) OR (bucket = 'AVAILABLE'::text))))
CHECK ((bucket = ANY (ARRAY['AVAILABLE'::text, 'DAMAGED'::text])))
CHECK ((delta = ANY (ARRAY['-1'::integer, 1])))
FOREIGN KEY (event_id) REFERENCES receipts(id)
FOREIGN KEY (refund_id) REFERENCES sale_items(refund_id)
FOREIGN KEY (sale_id) REFERENCES cash_sales(id)
FOREIGN KEY (supplier_entry) REFERENCES supplier_entries(id)
FOREIGN KEY (unit_token) REFERENCES units(token)
PRIMARY KEY (movement_id)
UNIQUE (refund_id)
UNIQUE (supplier_entry)
CREATE UNIQUE INDEX movement_receipt ON public.movements USING btree (unit_token, event_id)
CREATE UNIQUE INDEX movement_sale ON public.movements USING btree (unit_token, sale_id)
CREATE UNIQUE INDEX movements_pkey ON public.movements USING btree (movement_id)
CREATE UNIQUE INDEX movements_refund_id_key ON public.movements USING btree (refund_id)
CREATE UNIQUE INDEX movements_supplier_entry_key ON public.movements USING btree (supplier_entry)
~~~


### operating_expenses

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| business_day | date | Yes | — |
| description | character varying(120) | Yes | — |
| amount | bigint | Yes | — |
| recorded_by | text | Yes | — |
| recorded_at | timestamp with time zone | Yes | now() |

~~~sql
CHECK (((amount >= 1) AND (amount <= '99999999999'::bigint)))
CHECK ((length(TRIM(BOTH FROM description)) > 0))
FOREIGN KEY (recorded_by) REFERENCES shop_users(login)
PRIMARY KEY (id)
CREATE INDEX expenses_by_day ON public.operating_expenses USING btree (business_day)
CREATE UNIQUE INDEX operating_expenses_pkey ON public.operating_expenses USING btree (id)
~~~


### price_history

| Column | Type | Required | Default |
|---|---|---|---|
| sku | character varying(40) | Yes | — |
| revision | bigint | Yes | — |
| old_price | bigint | Yes | — |
| new_price | bigint | Yes | — |
| actor | text | Yes | — |
| reason | character varying(200) | Yes | — |
| changed_at | timestamp with time zone | Yes | now() |

~~~sql
CHECK (((new_price > 0) AND (new_price <> old_price)))
CHECK ((old_price > 0))
FOREIGN KEY (sku) REFERENCES variants(sku)
PRIMARY KEY (sku, revision)
CREATE UNIQUE INDEX price_history_pkey ON public.price_history USING btree (sku, revision)
~~~


### print_items

| Column | Type | Required | Default |
|---|---|---|---|
| job_id | uuid | Yes | — |
| token | uuid | Yes | — |

~~~sql
FOREIGN KEY (job_id) REFERENCES print_jobs(id)
FOREIGN KEY (token) REFERENCES units(token)
PRIMARY KEY (job_id, token)
CREATE UNIQUE INDEX print_items_pkey ON public.print_items USING btree (job_id, token)
~~~


### print_jobs

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| sku | character varying(40) | Yes | — |
| revision | bigint | Yes | — |
| price | bigint | Yes | — |
| actor | text | Yes | — |
| reason | character varying(200) | Yes | — |
| requested_at | timestamp with time zone | Yes | now() |

~~~sql
FOREIGN KEY (sku) REFERENCES variants(sku)
PRIMARY KEY (id)
CREATE UNIQUE INDEX print_jobs_pkey ON public.print_jobs USING btree (id)
~~~


### receipts

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| sku | character varying(40) | Yes | — |
| supplier | character varying(120) | Yes | — |
| invoice | character varying(80) | Yes | — |
| received | date | Yes | — |
| notes | character varying(500) | Yes | — |
| cost | bigint | Yes | — |
| qty | integer | Yes | — |
| entered_by | text | Yes | — |
| created_at | timestamp with time zone | Yes | now() |

~~~sql
CHECK (((qty >= 1) AND (qty <= 500)))
CHECK ((cost >= 0))
FOREIGN KEY (sku) REFERENCES variants(sku)
FOREIGN KEY (supplier) REFERENCES suppliers(name)
PRIMARY KEY (id)
UNIQUE (supplier, invoice, sku)
CREATE INDEX receipts_sku ON public.receipts USING btree (sku)
CREATE UNIQUE INDEX receipts_pkey ON public.receipts USING btree (id)
CREATE UNIQUE INDEX receipts_supplier_invoice_sku_key ON public.receipts USING btree (supplier, invoice, sku)
~~~


### sale_items

| Column | Type | Required | Default |
|---|---|---|---|
| sale_id | uuid | Yes | — |
| token | uuid | Yes | — |
| code | bigint | Yes | — |
| sku | text | Yes | — |
| name | text | Yes | — |
| price | bigint | Yes | — |
| cost | bigint | Yes | — |
| refund_id | uuid | No | — |
| returned_at | timestamp with time zone | No | — |
| returned_by | text | No | — |
| disposition | text | No | — |
| reason | character varying(200) | No | — |

~~~sql
CHECK ((cost >= 0))
CHECK ((disposition = ANY (ARRAY['AVAILABLE'::text, 'DAMAGED'::text])))
CHECK ((num_nonnulls(refund_id, returned_at, returned_by, disposition, reason) = ANY (ARRAY[0, 5])))
CHECK ((price > 0))
FOREIGN KEY (returned_by) REFERENCES shop_users(login)
FOREIGN KEY (sale_id) REFERENCES cash_sales(id)
FOREIGN KEY (token) REFERENCES units(token)
PRIMARY KEY (sale_id, token)
UNIQUE (refund_id)
CREATE INDEX returns_by_date ON public.sale_items USING btree (returned_at) WHERE (refund_id IS NOT NULL)
CREATE INDEX sale_items_sale ON public.sale_items USING btree (sale_id)
CREATE UNIQUE INDEX current_sale_per_unit ON public.sale_items USING btree (token) WHERE (refund_id IS NULL)
CREATE UNIQUE INDEX sale_items_pkey ON public.sale_items USING btree (sale_id, token)
CREATE UNIQUE INDEX sale_items_refund_id_key ON public.sale_items USING btree (refund_id)
~~~


### shop_users

| Column | Type | Required | Default |
|---|---|---|---|
| login | character varying(32) | Yes | — |
| password_hash | text | Yes | — |
| role | text | Yes | — |
| active | boolean | Yes | true |
| can_print | boolean | Yes | false |
| version | bigint | Yes | 0 |
| created_at | timestamp with time zone | Yes | now() |
| can_sell | boolean | Yes | true |
| can_orders | boolean | Yes | true |

~~~sql
CHECK ((role = ANY (ARRAY['ADMIN'::text, 'STAFF'::text])))
PRIMARY KEY (login)
CREATE UNIQUE INDEX shop_users_pkey ON public.shop_users USING btree (login)
~~~


### staff_months

| Column | Type | Required | Default |
|---|---|---|---|
| login | text | Yes | — |
| period | date | Yes | — |
| salary | bigint | Yes | — |
| target | bigint | Yes | — |
| commission_bp | integer | Yes | — |
| revision | bigint | Yes | 1 |
| bonus | bigint | Yes | 0 |
| deduction | bigint | Yes | 0 |
| advance | bigint | Yes | 0 |
| memo | character varying(300) | Yes | ''::character varying |
| paid_at | timestamp with time zone | No | — |
| paid_by | text | No | — |
| paid_commission | bigint | No | — |
| paid_net | bigint | No | — |
| expense_id | uuid | No | — |

~~~sql
CHECK (((commission_bp >= 0) AND (commission_bp <= 10000)))
CHECK ((EXTRACT(day FROM period) = (1)::numeric))
CHECK ((advance >= 0))
CHECK ((bonus >= 0))
CHECK ((deduction >= 0))
CHECK ((salary >= 0))
CHECK ((target >= 0))
FOREIGN KEY (expense_id) REFERENCES operating_expenses(id)
FOREIGN KEY (login) REFERENCES employees(login)
FOREIGN KEY (paid_by) REFERENCES shop_users(login)
PRIMARY KEY (login, period)
UNIQUE (expense_id)
CREATE UNIQUE INDEX staff_months_expense_id_key ON public.staff_months USING btree (expense_id)
CREATE UNIQUE INDEX staff_months_pkey ON public.staff_months USING btree (login, period)
~~~


### supplier_entries

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| supplier | character varying(120) | Yes | — |
| reference | character varying(120) | Yes | — |
| amount | bigint | Yes | — |
| token | uuid | No | — |
| actor | text | Yes | — |
| posted | timestamp with time zone | Yes | now() |

~~~sql
CHECK ((amount >= 0))
FOREIGN KEY (actor) REFERENCES shop_users(login)
FOREIGN KEY (supplier) REFERENCES suppliers(name)
FOREIGN KEY (token) REFERENCES units(token)
PRIMARY KEY (id)
UNIQUE (supplier, reference)
UNIQUE (token)
CREATE UNIQUE INDEX supplier_entries_pkey ON public.supplier_entries USING btree (id)
CREATE UNIQUE INDEX supplier_entries_supplier_reference_key ON public.supplier_entries USING btree (supplier, reference)
CREATE UNIQUE INDEX supplier_entries_token_key ON public.supplier_entries USING btree (token)
~~~


### suppliers

| Column | Type | Required | Default |
|---|---|---|---|
| name | character varying(120) | Yes | — |
| phone | character varying(32) | Yes | ''::character varying |
| address | character varying(240) | Yes | ''::character varying |
| revision | bigint | Yes | 0 |

~~~sql
PRIMARY KEY (name)
CREATE UNIQUE INDEX suppliers_pkey ON public.suppliers USING btree (name)
~~~


### units

| Column | Type | Required | Default |
|---|---|---|---|
| token | uuid | Yes | — |
| receipt_id | uuid | Yes | — |
| code | bigint | Yes | Identity |
| status | text | Yes | 'AVAILABLE'::text |
| last_print_revision | bigint | No | — |
| reserved_for | uuid | No | — |

~~~sql
CHECK (((reserved_for IS NULL) OR (status = 'AVAILABLE'::text)))
CHECK ((status = ANY (ARRAY['AVAILABLE'::text, 'DAMAGED'::text, 'SOLD'::text, 'SUPPLIER_RETURN'::text])))
FOREIGN KEY (receipt_id) REFERENCES receipts(id)
FOREIGN KEY (reserved_for) REFERENCES web_orders(id)
PRIMARY KEY (token)
UNIQUE (code)
CREATE INDEX held_units ON public.units USING btree (reserved_for) WHERE (reserved_for IS NOT NULL)
CREATE INDEX units_receipt ON public.units USING btree (receipt_id)
CREATE UNIQUE INDEX units_code_key ON public.units USING btree (code)
CREATE UNIQUE INDEX units_pkey ON public.units USING btree (token)
~~~


### variants

| Column | Type | Required | Default |
|---|---|---|---|
| sku | character varying(40) | Yes | — |
| name | character varying(120) | Yes | — |
| category | character varying(60) | Yes | — |
| price | bigint | Yes | — |
| reorder_level | integer | Yes | — |
| revision | bigint | Yes | 0 |
| published | boolean | Yes | false |
| garment_size | character varying(24) | Yes | ''::character varying |
| colour | character varying(48) | Yes | ''::character varying |
| photo | bytea | No | — |

~~~sql
CHECK ((price > 0))
CHECK ((reorder_level >= 0))
PRIMARY KEY (sku)
CREATE UNIQUE INDEX variants_pkey ON public.variants USING btree (sku)
~~~


### web_events

| Column | Type | Required | Default |
|---|---|---|---|
| order_id | uuid | No | — |
| actor | text | No | — |
| action | text | Yes | — |
| recorded_at | timestamp with time zone | Yes | now() |

~~~sql
FOREIGN KEY (actor) REFERENCES shop_users(login)
FOREIGN KEY (order_id) REFERENCES web_orders(id)
~~~


### web_lines

| Column | Type | Required | Default |
|---|---|---|---|
| order_id | uuid | Yes | — |
| sku | text | Yes | — |
| qty | integer | Yes | — |
| price | bigint | Yes | — |

~~~sql
CHECK (((qty >= 1) AND (qty <= 100)))
CHECK ((price > 0))
FOREIGN KEY (order_id) REFERENCES web_orders(id)
FOREIGN KEY (sku) REFERENCES variants(sku)
PRIMARY KEY (order_id, sku)
CREATE UNIQUE INDEX web_lines_pkey ON public.web_lines USING btree (order_id, sku)
~~~


### web_orders

| Column | Type | Required | Default |
|---|---|---|---|
| id | uuid | Yes | — |
| buyer | character varying(100) | Yes | — |
| phone | character varying(14) | Yes | — |
| address | character varying(300) | Yes | — |
| placed_at | timestamp with time zone | Yes | now() |
| state | text | Yes | 'NEW'::text |
| assigned | text | No | — |
| sale_id | uuid | No | — |

~~~sql
CHECK (((state = 'PAID'::text) = (sale_id IS NOT NULL)))
CHECK ((state = ANY (ARRAY['NEW'::text, 'CONFIRMED'::text, 'PAID'::text, 'CANCELLED'::text])))
FOREIGN KEY (assigned) REFERENCES shop_users(login)
FOREIGN KEY (sale_id) REFERENCES cash_sales(id)
PRIMARY KEY (id)
UNIQUE (sale_id)
CREATE INDEX order_assignee_state ON public.web_orders USING btree (assigned, state)
CREATE INDEX order_queue ON public.web_orders USING btree (state, placed_at)
CREATE UNIQUE INDEX web_orders_pkey ON public.web_orders USING btree (id)
CREATE UNIQUE INDEX web_orders_sale_id_key ON public.web_orders USING btree (sale_id)
~~~

