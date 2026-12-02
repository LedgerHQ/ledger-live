import type { IdentityProvider } from "@ledgerhq/auth";
import { selectKeyRingSecrets } from "@domain/entity-key-ring";
import { LkrpIdentityProvider } from "@ledgerhq/ledger-key-ring-protocol";
import type { KeyRingSession } from "../../types";
import { stateOf } from "../handles";
import type { V1KeypairStore } from "./sliceKeypairStore";

/**
 * The v1 identity provider: `LkrpIdentityProvider` signs with the raw member key, which only the
 * v1 keypair store hands out.
 */
export function createV1IdentityProvider(
  keypairStore: V1KeypairStore,
  readSession: () => KeyRingSession,
): IdentityProvider {
  return new LkrpIdentityProvider(() => ({
    trustchain: selectKeyRingSecrets({ trustchain: stateOf(readSession()) }).trustchain,
    memberCredentials: keypairStore.memberCredentials(),
  }));
}
