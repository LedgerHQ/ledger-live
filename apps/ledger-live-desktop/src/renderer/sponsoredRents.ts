import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { getKey, saveKeyNowUntilReset } from "~/renderer/storage";
import logger from "~/renderer/logger";

type RentsKey = "sponsoredRents" | "sponsoredRentsApart";

const OTHER_KEY: Readonly<Record<RentsKey, RentsKey>> = {
  sponsoredRents: "sponsoredRentsApart",
  sponsoredRentsApart: "sponsoredRents",
};

/** Call once the app data is decrypted: the saved rents are encrypted with the accounts.
 *
 * Ciphertext that can't be decrypted is kept and can't be written over, so the rents then move to
 * the other encrypted key, or the mark that blocks renting could never be saved. sponsoredRentsInUse
 * names the key in use: it holds no rent, so it stays unencrypted and readable. */
export function restoreSponsoredRents(): void {
  let key: RentsKey = "sponsoredRents";
  // The rents read now belong to this database: after a reset none of them may be written back.
  const saveKeyNow = saveKeyNowUntilReset();
  persistRents({
    read: async () => {
      const inUse: unknown = await getKey("app", "sponsoredRentsInUse");
      key = inUse === "sponsoredRentsApart" ? inUse : "sponsoredRents";
      const saved: unknown = await getKey("app", key);
      if (typeof saved === "string") {
        key = OTHER_KEY[key];
        // The mark lands before the switch, so the key in use never reads as holding no rent.
        await saveKeyNow("app", key, [{ $unreadableSince: Date.now() }]);
        await saveKeyNow("app", "sponsoredRentsInUse", key);
      }
      return saved;
    },
    write: saved => saveKeyNow("app", key, saved),
  }).catch(error => logger.critical(error));
}
