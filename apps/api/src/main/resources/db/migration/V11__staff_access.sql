ALTER TABLE shop_users
  ADD COLUMN can_sell boolean NOT NULL DEFAULT true,
  ADD COLUMN can_orders boolean NOT NULL DEFAULT true;
CREATE INDEX order_assignee_state ON web_orders(assigned,state);
