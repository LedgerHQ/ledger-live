import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { getKey, setKey } from "~/renderer/storage";
import logger from "~/renderer/logger";

/** Call once the app data is decrypted: the saved rents are encrypted with the accounts.
 *
 * Ciphertext that can't be decrypted is kept and can't be written over, so from then on the rents
 * go under a key of their own, also encrypted: otherwise the mark that blocks renting could never
 * be saved. Once it holds rents, that key has the newer ones and stays in use. */
export function restoreSponsoredRents(): void {
  let apart = false;
  persistRents({
    read: async () => {
      const kept: unknown = await getKey("app", "sponsoredRentsApart");
      // Ciphertext here too: its rents can't be told apart from none.
      if (typeof kept === "string") return kept;
      const rents = (kept as { rents?: unknown } | null | undefined)?.rents;
      if (rents !== undefined) {
        apart = true;
        return rents;
      }
      const saved: unknown = await getKey("app", "sponsoredRents");
      apart = saved != null && !Array.isArray(saved);
      return saved;
    },
    write: saved => {
      if (apart) setKey("app", "sponsoredRentsApart", { rents: saved });
      else setKey("app", "sponsoredRents", saved);
    },
  }).catch(error => logger.critical(error));
}
