ALTER TABLE variants ADD COLUMN revision bigint NOT NULL DEFAULT 0;
ALTER TABLE units ADD COLUMN last_print_revision bigint;

CREATE TABLE price_history (
    sku varchar(40) NOT NULL REFERENCES variants,
    revision bigint NOT NULL,
    old_price bigint NOT NULL CHECK(old_price > 0),
    new_price bigint NOT NULL CHECK(new_price > 0 AND new_price <> old_price),
    actor text NOT NULL,
    reason varchar(200) NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(sku, revision)
);
CREATE TABLE print_jobs (
    id uuid PRIMARY KEY,
    sku varchar(40) NOT NULL REFERENCES variants,
    revision bigint NOT NULL,
    price bigint NOT NULL,
    actor text NOT NULL,
    reason varchar(200) NOT NULL,
    requested_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE print_items (
    job_id uuid REFERENCES print_jobs,
    token uuid REFERENCES units,
    PRIMARY KEY(job_id, token)
);
