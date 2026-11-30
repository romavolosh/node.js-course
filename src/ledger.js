export function createLedger() {
  const events = [];

  function assertEvent(event) {
    if (!event?.parcelId || !event.type || !event.at) {
      throw new Error('event needs parcelId, type, and at');
    }
  }

  return {
    assertEvent,
    append(event) {
      assertEvent(event);
      events.push(Object.freeze({ ...event }));
    },
    all() {
      return events.map((event) => ({ ...event }));
    },
  };
}
