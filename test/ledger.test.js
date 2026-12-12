import assert from 'node:assert/strict';
import test from 'node:test';
import { createLedger } from '@hold/ledger';

test('the ledger maps rows through the injected query', async () => {
  const calls = [];
  const ledger = createLedger({
    async query(text, values) {
      calls.push({ text, values });
      return {
        rows: [
          {
            id: 'p1',
            resident_id: 'r1',
            shelf_id: 's1',
            carrier_code: 'NP-1',
            status: 'received',
            received_at: '2026-10-01T10:00:00.000Z',
            resident_name: 'Олена Коваль',
            shelf_code: 'A-1',
            events: [{ type: 'arrived', at: '2026-10-01T10:00:00.000Z' }],
          },
        ],
      };
    },
  });
  const list = await ledger.list({ limit: 50, offset: 0 });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].values, [50, 0]);
  assert.match(calls[0].text, /FROM parcels/);
  assert.match(calls[0].text, /LIMIT \$1 OFFSET \$2/);
  assert.equal(list[0].residentId, 'r1');
  assert.equal(list[0].shelfCode, 'A-1');
  assert.equal(list[0].events[0].type, 'arrived');
  assert.equal(list[0].receivedAt, '2026-10-01T10:00:00.000Z');
});
