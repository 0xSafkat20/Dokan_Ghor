ALTER TABLE units ADD COLUMN reserved_for uuid REFERENCES web_orders(id),
  ADD CHECK (reserved_for IS NULL OR status='AVAILABLE');
CREATE INDEX held_units ON units(reserved_for) WHERE reserved_for IS NOT NULL;

-- Caller locks the order first. A short allocation is rolled back as a whole.
CREATE FUNCTION reserve_web_units(target uuid) RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE line record;
BEGIN
  FOR line IN SELECT sku,qty FROM web_lines WHERE order_id=target ORDER BY sku LOOP
    UPDATE units SET reserved_for=target WHERE token IN (
      SELECT u.token FROM units u JOIN receipts r ON r.id=u.receipt_id
      WHERE r.sku=line.sku AND u.status='AVAILABLE' AND u.reserved_for IS NULL
      ORDER BY u.code LIMIT line.qty FOR UPDATE OF u
    );
    IF (SELECT count(*) FROM units u JOIN receipts r ON r.id=u.receipt_id
        WHERE u.reserved_for=target AND r.sku=line.sku) <> line.qty THEN
      UPDATE units SET reserved_for=NULL WHERE reserved_for=target;
      RETURN false;
    END IF;
  END LOOP;
  RETURN true;
END $$;

-- Keep existing assignments intact. Flag shortages in the queue for owner review.
DO $$
DECLARE pending record;
BEGIN
  FOR pending IN SELECT id FROM web_orders WHERE state='CONFIRMED' ORDER BY placed_at,id LOOP
    PERFORM reserve_web_units(pending.id);
  END LOOP;
END $$;
