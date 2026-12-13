ALTER TABLE employees ADD COLUMN emergency varchar(120) NOT NULL DEFAULT '',
 ADD COLUMN shift_start time;
ALTER TABLE attendance ADD COLUMN clock_in timestamptz,
 ADD COLUMN clock_out timestamptz, ADD COLUMN late boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX one_open_shift ON attendance(login) WHERE clock_in IS NOT NULL AND clock_out IS NULL;
CREATE TABLE leave_requests(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 login text NOT NULL REFERENCES employees(login), starts date NOT NULL, ends date NOT NULL,
 reason varchar(300) NOT NULL, state text NOT NULL DEFAULT 'Pending' CHECK(state IN ('Pending','Approved','Declined')),
 decided_by text REFERENCES shop_users(login), decided_at timestamptz,
 CHECK(ends>=starts AND ends-starts<=365)
);
CREATE INDEX leave_by_login ON leave_requests(login,starts,ends);
ALTER TABLE staff_months ADD COLUMN bonus bigint NOT NULL DEFAULT 0 CHECK(bonus>=0),
 ADD COLUMN deduction bigint NOT NULL DEFAULT 0 CHECK(deduction>=0),
 ADD COLUMN advance bigint NOT NULL DEFAULT 0 CHECK(advance>=0),
 ADD COLUMN memo varchar(300) NOT NULL DEFAULT '',
 ADD COLUMN paid_at timestamptz, ADD COLUMN paid_by text REFERENCES shop_users(login),
 ADD COLUMN paid_commission bigint, ADD COLUMN paid_net bigint;
