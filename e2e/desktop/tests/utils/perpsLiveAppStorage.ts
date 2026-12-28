import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { getPerpsLiveAppStorageEntries } from "@ledgerhq/live-e2e-shared/perps/perpsLiveAppStorage";
import { getSavedAccountId } from "tests/utils/userdata";

export const getPerpsLiveAppStorage =
  (account: Account, options: { featureFlags?: Record<string, boolean> } = {}) =>
  async ({ userdataFile }: { userdataFile: string }) =>
    getPerpsLiveAppStorageEntries(await getSavedAccountId(userdataFile, account), options);
