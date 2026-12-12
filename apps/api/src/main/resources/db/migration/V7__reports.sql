CREATE INDEX cash_sales_time ON cash_sales(sold_at);
CREATE TABLE operating_expenses (
    id uuid PRIMARY KEY,
    business_day date NOT NULL,
    description varchar(120) NOT NULL CHECK(length(trim(description))>0),
    amount bigint NOT NULL CHECK(amount BETWEEN 1 AND 99999999999),
    recorded_by text NOT NULL REFERENCES shop_users(login),
    recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX expenses_by_day ON operating_expenses(business_day);
