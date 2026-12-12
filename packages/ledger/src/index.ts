export interface LedgerQuery {
  query(
    text: string,
    values: readonly unknown[],
  ): Promise<{ rows: LedgerRow[] }>;
}

export interface LedgerEvent {
  type: string;
  at: string;
}

export interface LedgerRow {
  id: string;
  resident_id: string;
  shelf_id: string;
  carrier_code: string;
  status: string;
  received_at: string | Date;
  resident_name: string;
  shelf_code: string;
  events: Array<{ type: string; at: string | Date }>;
}

export interface LedgerParcel {
  id: string;
  residentId: string;
  shelfId: string;
  carrierCode: string;
  status: string;
  receivedAt: string;
  residentName: string;
  shelfCode: string;
  events: LedgerEvent[];
}

export type LedgerListOptions = {
  limit: number;
  offset: number;
};

const listSql = `SELECT p.id, p.resident_id, p.shelf_id, p.carrier_code, p.status,
       p.received_at, r.name AS resident_name, s.code AS shelf_code,
       COALESCE(
         json_agg(
           json_build_object('type', e.type, 'at', e.at)
           ORDER BY e.id
         ) FILTER (WHERE e.id IS NOT NULL),
         '[]'::json
       ) AS events
  FROM parcels p
  JOIN residents r ON r.id = p.resident_id
  JOIN shelves s ON s.id = p.shelf_id
  LEFT JOIN events e ON e.parcel_id = p.id
  GROUP BY p.id, r.name, s.code
  ORDER BY p.received_at, p.id
  LIMIT $1 OFFSET $2`;

function iso(value: string | Date) {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function present(row: LedgerRow): LedgerParcel {
  return {
    id: row.id,
    residentId: row.resident_id,
    shelfId: row.shelf_id,
    carrierCode: row.carrier_code,
    status: row.status,
    receivedAt: iso(row.received_at),
    residentName: row.resident_name,
    shelfCode: row.shelf_code,
    events: row.events.map((event) => ({
      type: event.type,
      at: iso(event.at),
    })),
  };
}

export function createLedger(db: LedgerQuery) {
  return {
    async list(options: LedgerListOptions): Promise<LedgerParcel[]> {
      const found = await db.query(listSql, [options.limit, options.offset]);
      return found.rows.map(present);
    },
  };
}
