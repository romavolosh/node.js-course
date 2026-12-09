export interface LedgerQuery {
    query(text: string, values: readonly unknown[]): Promise<{
        rows: LedgerRow[];
    }>;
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
    events: Array<{
        type: string;
        at: string | Date;
    }>;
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
export declare function createLedger(db: LedgerQuery): {
    list(): Promise<LedgerParcel[]>;
};
