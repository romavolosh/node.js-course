CREATE TABLE residents (
  id text PRIMARY KEY,
  name text NOT NULL,
  room text NOT NULL
);

CREATE TABLE shelves (
  id text PRIMARY KEY,
  code text NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0)
);

CREATE TABLE parcels (
  id text PRIMARY KEY,
  resident_id text NOT NULL REFERENCES residents (id),
  shelf_id text NOT NULL REFERENCES shelves (id),
  carrier_code text NOT NULL,
  status text NOT NULL CHECK (
    status IN ('received', 'notified', 'claimed', 'expired')
  ),
  received_at timestamptz NOT NULL
);

CREATE TABLE events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parcel_id text NOT NULL REFERENCES parcels (id),
  type text NOT NULL,
  at timestamptz NOT NULL
);

CREATE TABLE idempotency (
  key text PRIMARY KEY,
  operation text NOT NULL,
  response jsonb NOT NULL
);
