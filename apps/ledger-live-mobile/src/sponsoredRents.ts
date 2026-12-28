import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { SPONSORED_RENTS_KEY as KEY } from "LLM/storage/constants";
import mmkvStorageWrapper from "LLM/storage/mmkvStorageWrapper";
import logger from "./logger";

/** Always in MMKV, whichever backend the storage migration selects: only its strict read tells a
 * missing key from a value it can't read, and a rent hold must never be read as none. */
export function restoreSponsoredRents(): Promise<void> {
  return persistRents({
    read: () => Promise.resolve().then(() => mmkvStorageWrapper.getStrict<unknown>(KEY)),
    write: saved => {
      Promise.resolve()
        .then(() => mmkvStorageWrapper.save(KEY, saved))
        .catch(error => logger.critical(error));
    },
  });
}
