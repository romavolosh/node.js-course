import { assertTransition } from './parcel.js';

export function createClaim({ parcels, registry, ledger }) {
  function requireParcel(id) {
    const parcel = parcels.get(id);
    if (!parcel) throw new Error(`unknown parcel ${id}`);
    return parcel;
  }

  function move({ id, at }, to, { freesSlot }) {
    const parcel = requireParcel(id);
    const event = { parcelId: id, type: to, at };
    assertTransition(parcel.status, to);
    ledger.assertEvent(event);
    if (freesSlot) registry.freeSlot(parcel.shelfId);
    parcel.status = to;
    ledger.append(event);
  }

  return {
    notify(input) {
      move(input, 'notified', { freesSlot: false });
    },

    claim(input) {
      move(input, 'claimed', { freesSlot: true });
    },

    expire(input) {
      move(input, 'expired', { freesSlot: true });
    },
  };
}
