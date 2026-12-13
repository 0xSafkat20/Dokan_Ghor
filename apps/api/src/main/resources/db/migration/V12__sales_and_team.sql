ALTER TABLE employees ADD COLUMN photo text;
CREATE TABLE staff_months (
 login text REFERENCES employees(login), period date CHECK(extract(day from period)=1),
 salary bigint NOT NULL CHECK(salary>=0), target bigint NOT NULL CHECK(target>=0),
 commission_bp integer NOT NULL CHECK(commission_bp BETWEEN 0 AND 10000),
 revision bigint NOT NULL DEFAULT 1, PRIMARY KEY(login,period)
);
CREATE TABLE attendance (
 login text REFERENCES employees(login), day date,
 status text NOT NULL CHECK(status IN ('Present','Absent','Leave','Off')),
 recorded_by text NOT NULL REFERENCES shop_users(login), recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(login,day)
);
ALTER TABLE customers ADD COLUMN address varchar(300) NOT NULL DEFAULT '',
 ADD COLUMN email varchar(160) NOT NULL DEFAULT '', ADD COLUMN revision bigint NOT NULL DEFAULT 0;
ALTER TABLE cash_sales ADD COLUMN source varchar(20) NOT NULL DEFAULT 'Shop',
 ADD COLUMN delivery bigint NOT NULL DEFAULT 0 CHECK(delivery>=0),
 ADD COLUMN notes varchar(300) NOT NULL DEFAULT '',
 ADD CONSTRAINT sale_paid CHECK(tendered>=total+delivery);
UPDATE cash_sales SET source='Website' WHERE id IN (SELECT sale_id FROM web_orders);
CREATE INDEX attendance_day ON attendance(day);
