CREATE TABLE shop_users (
    login varchar(32) PRIMARY KEY,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('ADMIN','STAFF')),
    active boolean NOT NULL DEFAULT true,
    can_print boolean NOT NULL DEFAULT false,
    version bigint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE account_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor varchar(32) NOT NULL REFERENCES shop_users,
    subject varchar(32) NOT NULL REFERENCES shop_users,
    action text NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT now()
);
