import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { getKey, setKey } from "~/renderer/storage";
import logger from "~/renderer/logger";

type RentsKey = "sponsoredRents" | "sponsoredRentsApart";

/** Call once the app data is decrypted: the saved rents are encrypted with the accounts.
 *
 * Ciphertext that can't be decrypted is kept and can't be written over, so from then on the rents
 * go, unencrypted, under a key of their own: otherwise the mark that blocks renting could never be
 * saved. Once there, that key holds the newer rents and stays in use. */
export function restoreSponsoredRents(): void {
  let key: RentsKey = "sponsoredRents";
  persistRents({
    read: async () => {
      const apart = await getKey("app", "sponsoredRentsApart");
      if (apart != null) {
        key = "sponsoredRentsApart";
        return apart;
      }
      const saved: unknown = await getKey("app", "sponsoredRents");
      key = saved == null || Array.isArray(saved) ? "sponsoredRents" : "sponsoredRentsApart";
      return saved;
    },
    write: saved => setKey("app", key, saved),
  }).catch(error => logger.critical(error));
}
