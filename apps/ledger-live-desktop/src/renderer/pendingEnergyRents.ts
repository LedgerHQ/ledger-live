import { loadRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import logger from "~/renderer/logger";
import { hasBeenDecrypted, openPendingEnergyRents } from "~/renderer/storage";

/** Never rejects, and nothing has to wait for it: while the rents aren't read, no account can rent
 * energy, and the next unlock or start retries. */
export async function loadPendingEnergyRents(): Promise<void> {
  try {
    const dataIsEncrypted = !(await hasBeenDecrypted());
    if (dataIsEncrypted) return;
    await loadRents(openPendingEnergyRents());
  } catch (error) {
    logger.error("Pending energy rents read failed", error);
  }
}
