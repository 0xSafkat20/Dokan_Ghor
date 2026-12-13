ALTER TABLE variants ADD COLUMN garment_size varchar(24) NOT NULL DEFAULT '',
  ADD COLUMN colour varchar(48) NOT NULL DEFAULT '',
  ADD COLUMN photo bytea;
ALTER TABLE staff_months ADD COLUMN expense_id uuid UNIQUE REFERENCES operating_expenses(id);
