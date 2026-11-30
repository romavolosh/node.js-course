export function createRegistry() {
  const residents = new Map();
  const shelves = new Map();

  function requireShelf(id) {
    const shelf = shelves.get(id);
    if (!shelf) throw new Error(`unknown shelf ${id}`);
    return shelf;
  }

  function assertCanTake(id) {
    const shelf = requireShelf(id);
    if (shelf.used >= shelf.capacity) {
      throw new Error(`shelf full ${id}`);
    }
  }

  return {
    addResident(resident) {
      if (!resident.id || !resident.name || !resident.room) {
        throw new Error('resident needs id, name, and room');
      }
      if (residents.has(resident.id)) {
        throw new Error(`duplicate resident ${resident.id}`);
      }
      residents.set(resident.id, { ...resident });
    },

    addShelf(shelf) {
      if (
        !shelf.id ||
        !shelf.code ||
        !Number.isInteger(shelf.capacity) ||
        shelf.capacity < 1
      ) {
        throw new Error('shelf needs id, code, and a positive capacity');
      }
      if (shelves.has(shelf.id)) {
        throw new Error(`duplicate shelf ${shelf.id}`);
      }
      shelves.set(shelf.id, { ...shelf, used: 0 });
    },

    requireResident(id) {
      const resident = residents.get(id);
      if (!resident) throw new Error(`unknown resident ${id}`);
      return { ...resident };
    },

    assertCanTake,
    takeSlot(id) {
      assertCanTake(id);
      requireShelf(id).used += 1;
    },

    freeSlot(id) {
      const shelf = requireShelf(id);
      if (shelf.used === 0) throw new Error(`shelf empty ${id}`);
      shelf.used -= 1;
    },

    used(id) {
      return requireShelf(id).used;
    },
  };
}
