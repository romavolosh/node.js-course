export const STATUSES = Object.freeze([
  'received',
  'notified',
  'claimed',
  'expired',
]);

export const TRANSITIONS = Object.freeze({
  received: Object.freeze(['notified', 'claimed', 'expired']),
  notified: Object.freeze(['claimed', 'expired']),
  claimed: Object.freeze([]),
  expired: Object.freeze([]),
});

export function assertInitial(status) {
  if (status !== 'received' || !STATUSES.includes(status)) {
    throw new Error(`illegal initial status ${status}`);
  }
}

export function assertTransition(from, to) {
  const allowed = TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    throw new Error(`illegal transition ${from} -> ${to}`);
  }
}
