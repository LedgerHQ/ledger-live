import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { getKey, setKey } from "~/renderer/storage";
import logger from "~/renderer/logger";

/** Call once the app data is decrypted: the saved rents are encrypted with the accounts. */
export function restoreSponsoredRents(): void {
  persistRents({
    read: () => getKey("app", "sponsoredRents"),
    write: saved => setKey("app", "sponsoredRents", saved),
  }).catch(error => logger.critical(error));
}
