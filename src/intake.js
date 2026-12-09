import { assertInitial } from './parcel.js';

export function createIntake({ parcels, registry, ledger }) {
  return {
    receive({ id, residentId, shelfId, carrierCode, at }) {
      if (!id || !carrierCode || !at) {
        throw new Error('parcel needs id, carrierCode, and at');
      }
      const initial = 'received';
      assertInitial(initial);
      registry.requireResident(residentId);
      registry.assertCanTake(shelfId);
      if (parcels.has(id)) throw new Error(`duplicate parcel ${id}`);

      const parcel = {
        id,
        residentId,
        shelfId,
        carrierCode,
        status: initial,
        receivedAt: at,
      };
      const event = { parcelId: id, type: 'arrived', at };
      ledger.assertEvent(event);
      registry.takeSlot(shelfId);
      parcels.set(id, parcel);
      ledger.append(event);
      return { ...parcel };
    },
  };
}
