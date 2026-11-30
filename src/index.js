import { createClaim } from './claim.js';
import { createIntake } from './intake.js';
import { createLedger } from './ledger.js';
import { createRegistry } from './registry.js';

export function createApp() {
  const parcels = new Map();
  const registry = createRegistry();
  const ledger = createLedger();

  return {
    registry,
    ledger,
    intake: createIntake({ parcels, registry, ledger }),
    claim: createClaim({ parcels, registry, ledger }),
    parcel(id) {
      const found = parcels.get(id);
      if (!found) throw new Error(`unknown parcel ${id}`);
      return { ...found };
    },
  };
}
