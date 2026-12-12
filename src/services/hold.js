import { requestContext } from '../context.js';
import { problem } from '../errors.js';
import { log } from '../log.js';

function requireActor() {
  const ctx = requestContext.getStore();
  if (!ctx?.businessProcessId) {
    throw problem(500, 'no_process', 'business process is missing');
  }
  if (!ctx.actor) {
    throw problem(401, 'no_actor', 'actor is required');
  }
}

function required(input, fields, code, message) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw problem(400, code, message);
  }
  for (const field of fields) {
    if (
      input[field] === undefined ||
      input[field] === null ||
      input[field] === ''
    ) {
      throw problem(400, code, message);
    }
  }
}

export function createHold(store) {
  return {
    async addResident(input) {
      requireActor();
      required(
        input,
        ['id', 'name', 'room'],
        'bad_resident',
        'resident needs id, name, and room',
      );
      log('info', 'addResident', { residentId: input.id });
      return store.addResident(input);
    },

    async addShelf(input) {
      requireActor();
      required(
        input,
        ['id', 'code', 'capacity'],
        'bad_shelf',
        'shelf needs id, code, and capacity',
      );
      log('info', 'addShelf', { shelfId: input.id });
      return store.addShelf(input);
    },

    async receive(input) {
      requireActor();
      required(
        input,
        ['id', 'residentId', 'shelfId', 'carrierCode', 'at'],
        'bad_parcel',
        'parcel needs id, residentId, shelfId, carrierCode, and at',
      );
      log('info', 'receive', { parcelId: input.id });
      return store.receive(input);
    },

    async notify(input) {
      requireActor();
      required(input, ['id', 'at'], 'bad_parcel', 'notify needs id and at');
      log('info', 'notify', { parcelId: input.id });
      return store.notify(input);
    },

    async claim(input) {
      requireActor();
      required(input, ['id', 'at'], 'bad_parcel', 'claim needs id and at');
      log('info', 'claim', { parcelId: input.id });
      return store.claim(input);
    },

    async expire(input) {
      requireActor();
      required(input, ['id', 'at'], 'bad_parcel', 'expire needs id and at');
      log('info', 'expire', { parcelId: input.id });
      return store.expire(input);
    },

    async parcel(id) {
      requireActor();
      log('info', 'parcel', { parcelId: id });
      return store.getParcel(id);
    },

    async parcels(options) {
      requireActor();
      log('info', 'parcels', {});
      return store.listParcels(options);
    },

    async shelf(id) {
      requireActor();
      log('info', 'shelf', { shelfId: id });
      return store.getShelf(id);
    },
  };
}
