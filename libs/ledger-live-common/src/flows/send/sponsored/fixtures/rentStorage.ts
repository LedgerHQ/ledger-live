import type { PendingEnergyRent } from "@domain/entity-pending-energy-rent";
import type { RentStorage } from "../../../../bridge/generic-coin-framework/sponsoredRents";

/** Keeps what it's given as JSON, as a disk does. `onSave` runs before each write. */
export function fakeRentStorage(
  saved?: unknown,
  onSave: (rents: PendingEnergyRent[]) => void | Promise<void> = () => {},
): RentStorage & { saved: () => unknown } {
  let disk = JSON.stringify(saved);
  const read = () => (disk === undefined ? undefined : JSON.parse(disk));
  return {
    load: async () => read(),
    save: async rents => {
      await onSave(rents);
      disk = JSON.stringify(rents);
    },
    saved: read,
  };
}
