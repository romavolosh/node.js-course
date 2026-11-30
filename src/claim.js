import { assertTransition } from './parcel.js';

export function createClaim({ parcels, registry, ledger }) {
  function requireParcel(id) {
    const parcel = parcels.get(id);
    if (!parcel) throw new Error(`unknown parcel ${id}`);
    return parcel;
  }

  return {
    notify({ id, at }) {
      const parcel = requireParcel(id);
      const event = { parcelId: id, type: 'notified', at };
      assertTransition(parcel.status, 'notified');
      ledger.assertEvent(event);
      parcel.status = 'notified';
      ledger.append(event);
    },

    claim({ id, at }) {
      const parcel = requireParcel(id);
      const event = { parcelId: id, type: 'claimed', at };
      assertTransition(parcel.status, 'claimed');
      ledger.assertEvent(event);
      registry.freeSlot(parcel.shelfId);
      parcel.status = 'claimed';
      ledger.append(event);
    },

    expire({ id, at }) {
      const parcel = requireParcel(id);
      const event = { parcelId: id, type: 'expired', at };
      assertTransition(parcel.status, 'expired');
      ledger.assertEvent(event);
      registry.freeSlot(parcel.shelfId);
      parcel.status = 'expired';
      ledger.append(event);
    },
  };
}
