UPDATE parcels
SET carrier_code = btrim(carrier_code)
WHERE carrier_code IS DISTINCT FROM btrim(carrier_code);

INSERT INTO schema_migrations (id)
VALUES ('normalize-carrier')
ON CONFLICT DO NOTHING;
