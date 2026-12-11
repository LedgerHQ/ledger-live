import type { GetOrCreateTrustchainCallbacks } from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18IdentitySeedMismatchError } from "../errors";
import { TRUSTCHAIN_ROOT_PATH } from "../internals/constants";
import { sameId } from "../internals/storedIdentity";
import type { App18DeviceStep } from "./resolveApp18Identity";

type OnInitialResponse = NonNullable<GetOrCreateTrustchainCallbacks["onInitialResponse"]>;

/** Refuses another trustchain before the SDK writes; undefined without a Ledger Sync root. */
export function app18SeedGuard({
  ledgerSyncRootId,
}: Pick<App18DeviceStep, "ledgerSyncRootId">): OnInitialResponse | undefined {
  if (ledgerSyncRootId === undefined) return undefined;
  return trustchains => {
    // The SDK keeps the last trustchain listing the root path.
    const root = Object.keys(trustchains)
      .filter(id => TRUSTCHAIN_ROOT_PATH in trustchains[id])
      .at(-1);
    if (root === undefined || !sameId(root, ledgerSyncRootId)) {
      throw new App18IdentitySeedMismatchError();
    }
  };
}
