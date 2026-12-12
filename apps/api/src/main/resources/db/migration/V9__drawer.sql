CREATE TABLE drawer_days (
 day date PRIMARY KEY, opening bigint NOT NULL CHECK(opening>=0),
 opened_by text NOT NULL REFERENCES shop_users, opened_at timestamptz NOT NULL DEFAULT now(),
 closed_by text REFERENCES shop_users, closed_at timestamptz,
 counted bigint CHECK(counted>=0), net bigint,
 CHECK(num_nonnulls(closed_by,closed_at,counted,net) IN (0,4))
);
CREATE UNIQUE INDEX one_open_drawer ON drawer_days((true)) WHERE closed_at IS NULL;
CREATE TABLE exchanges (
 refund_id uuid PRIMARY KEY REFERENCES sale_items(refund_id),
 replacement uuid UNIQUE NOT NULL REFERENCES cash_sales,
 actor text NOT NULL REFERENCES shop_users, posted timestamptz NOT NULL DEFAULT now()
);
