CREATE INDEX CONCURRENTLY IF NOT EXISTS events_parcel_id_idx ON events (parcel_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS parcels_status_idx ON parcels (status);
