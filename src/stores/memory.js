import { assertInitial, assertTransition } from '../domain/parcel.js';
import { problem } from '../errors.js';
import { log } from '../log.js';

export function createMemoryStore() {
  const residents = new Map();
  const shelves = new Map();
  const parcels = new Map();
  const events = [];
  const saved = new Map();
  const keyTail = new Map();
  let reads = 0;
  let broken = false;
  let afterReplay = null;

  function read() {
    reads += 1;
  }

  function runExclusive(key, work) {
    if (!key) return work();
    const previous = keyTail.get(key) ?? Promise.resolve();
    const run = previous.then(work, work);
    keyTail.set(
      key,
      run.then(
        () => undefined,
        () => undefined,
      ),
    );
    return run;
  }

  async function afterReplayGate() {
    if (afterReplay) await afterReplay();
  }

  function eventsOf(parcelId) {
    return events
      .filter((event) => event.parcelId === parcelId)
      .map((event) => ({ type: event.type, at: event.at }));
  }

  function view(parcel) {
    const resident = residents.get(parcel.residentId);
    const shelf = shelves.get(parcel.shelfId);
    return {
      id: parcel.id,
      residentId: parcel.residentId,
      shelfId: parcel.shelfId,
      carrierCode: parcel.carrierCode,
      status: parcel.status,
      receivedAt: parcel.receivedAt,
      residentName: resident.name,
      shelfCode: shelf.code,
      events: eventsOf(parcel.id),
    };
  }

  function replay(operation, key) {
    if (!key) return null;
    const hit = saved.get(key);
    if (!hit) return null;
    if (hit.operation !== operation) {
      throw problem(
        409,
        'idempotency_conflict',
        'idempotency key is already used',
      );
    }
    log('info', 'store.replay', { operation, result: 'ok' });
    return hit.body;
  }

  function remember(operation, key, body) {
    if (key) saved.set(key, { operation, body: structuredClone(body) });
    return body;
  }

  function guardTransition(parcel, to) {
    try {
      assertTransition(parcel.status, to);
    } catch (error) {
      throw problem(409, 'illegal_transition', error.message);
    }
  }

  function applyTransition(parcel, to, type, at) {
    guardTransition(parcel, to);
    if (to === 'claimed' || to === 'expired') {
      shelves.get(parcel.shelfId).used -= 1;
    }
    parcel.status = to;
    events.push({ parcelId: parcel.id, type, at });
    return view(parcel);
  }

  return {
    reads() {
      return reads;
    },

    resetReads() {
      reads = 0;
    },

    failNext() {
      broken = true;
    },

    blockAfterReplay() {
      let release;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      let armed = true;
      afterReplay = async () => {
        if (!armed) return;
        armed = false;
        await gate;
      };
      return () => {
        afterReplay = null;
        release();
      };
    },

    async addResident(input) {
      log('info', 'store.addResident', { residentId: input.id, result: 'ok' });
      if (residents.has(input.id)) {
        throw problem(
          409,
          'duplicate_resident',
          `duplicate resident ${input.id}`,
        );
      }
      const resident = { id: input.id, name: input.name, room: input.room };
      residents.set(input.id, resident);
      return { ...resident };
    },

    async addShelf(input) {
      log('info', 'store.addShelf', { shelfId: input.id, result: 'ok' });
      if (!Number.isInteger(input.capacity) || input.capacity < 1) {
        throw problem(400, 'bad_shelf', 'capacity must be a positive integer');
      }
      if (shelves.has(input.id)) {
        throw problem(409, 'duplicate_shelf', `duplicate shelf ${input.id}`);
      }
      const shelf = {
        id: input.id,
        code: input.code,
        capacity: input.capacity,
        used: 0,
      };
      shelves.set(input.id, shelf);
      return { ...shelf };
    },

    async receive(input) {
      return runExclusive(input.idempotencyKey, async () => {
        const cached = replay('receive', input.idempotencyKey);
        if (cached) return cached;
        await afterReplayGate();
        log('info', 'store.receive', { parcelId: input.id, result: 'start' });
        if (!residents.has(input.residentId)) {
          throw problem(
            404,
            'unknown_resident',
            `unknown resident ${input.residentId}`,
          );
        }
        const shelf = shelves.get(input.shelfId);
        if (!shelf) {
          throw problem(404, 'unknown_shelf', `unknown shelf ${input.shelfId}`);
        }
        if (parcels.has(input.id)) {
          throw problem(
            409,
            'duplicate_parcel',
            `duplicate parcel ${input.id}`,
          );
        }
        if (shelf.used >= shelf.capacity) {
          throw problem(409, 'shelf_full', `shelf full ${input.shelfId}`);
        }
        try {
          assertInitial('received');
        } catch (error) {
          throw problem(400, 'bad_status', error.message);
        }
        if (broken) {
          broken = false;
          log('error', 'store.receive', { parcelId: input.id, result: 'fail' });
          throw problem(503, 'store_unavailable', 'store unavailable');
        }
        shelf.used += 1;
        const parcel = {
          id: input.id,
          residentId: input.residentId,
          shelfId: input.shelfId,
          carrierCode: input.carrierCode,
          status: 'received',
          receivedAt: input.at,
        };
        parcels.set(parcel.id, parcel);
        events.push({ parcelId: parcel.id, type: 'arrived', at: input.at });
        log('info', 'store.receive', { parcelId: input.id, result: 'ok' });
        return remember('receive', input.idempotencyKey, view(parcel));
      });
    },

    async notify(input) {
      return runExclusive(input.idempotencyKey, async () => {
        const cached = replay('notify', input.idempotencyKey);
        if (cached) return cached;
        await afterReplayGate();
        log('info', 'store.notify', { parcelId: input.id, result: 'ok' });
        const parcel = parcels.get(input.id);
        if (!parcel) {
          throw problem(404, 'unknown_parcel', `unknown parcel ${input.id}`);
        }
        return remember(
          'notify',
          input.idempotencyKey,
          applyTransition(parcel, 'notified', 'notified', input.at),
        );
      });
    },

    async claim(input) {
      return runExclusive(input.idempotencyKey, async () => {
        const cached = replay('claim', input.idempotencyKey);
        if (cached) return cached;
        await afterReplayGate();
        log('info', 'store.claim', { parcelId: input.id, result: 'ok' });
        const parcel = parcels.get(input.id);
        if (!parcel) {
          throw problem(404, 'unknown_parcel', `unknown parcel ${input.id}`);
        }
        return remember(
          'claim',
          input.idempotencyKey,
          applyTransition(parcel, 'claimed', 'claimed', input.at),
        );
      });
    },

    async expire(input) {
      return runExclusive(input.idempotencyKey, async () => {
        const cached = replay('expire', input.idempotencyKey);
        if (cached) return cached;
        await afterReplayGate();
        log('info', 'store.expire', { parcelId: input.id, result: 'ok' });
        const parcel = parcels.get(input.id);
        if (!parcel) {
          throw problem(404, 'unknown_parcel', `unknown parcel ${input.id}`);
        }
        return remember(
          'expire',
          input.idempotencyKey,
          applyTransition(parcel, 'expired', 'expired', input.at),
        );
      });
    },

    async getParcel(id) {
      log('info', 'store.getParcel', { parcelId: id, result: 'ok' });
      read();
      const parcel = parcels.get(id);
      if (!parcel) {
        throw problem(404, 'unknown_parcel', `unknown parcel ${id}`);
      }
      return view(parcel);
    },

    async listParcels() {
      log('info', 'store.listParcels', { result: 'ok' });
      read();
      return [...parcels.values()].map((parcel) => view(parcel));
    },

    async getShelf(id) {
      log('info', 'store.getShelf', { shelfId: id, result: 'ok' });
      read();
      const shelf = shelves.get(id);
      if (!shelf) {
        throw problem(404, 'unknown_shelf', `unknown shelf ${id}`);
      }
      return { ...shelf };
    },
  };
}
