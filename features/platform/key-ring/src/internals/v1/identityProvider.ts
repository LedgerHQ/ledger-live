import type { IdentityProvider } from "@ledgerhq/auth";
import { selectKeyRingSecrets } from "@domain/entity-key-ring";
import { LkrpIdentityProvider } from "@ledgerhq/ledger-key-ring-protocol";
import type { KeyRingSession } from "../../types";
import { stateOf } from "../handles";
import type { KeyRingMemberKeyRecord } from "@domain/entity-key-ring";

/**
 * The v1 identity provider: `LkrpIdentityProvider` signs with the raw member key, which it reads
 * from the store through `readMemberKey`.
 */
export function createV1IdentityProvider(
  readMemberKey: () => KeyRingMemberKeyRecord | null,
  readSession: () => KeyRingSession,
): IdentityProvider {
  return new LkrpIdentityProvider(() => ({
    trustchain: selectKeyRingSecrets({ trustchain: stateOf(readSession()) }).trustchain,
    memberCredentials: readMemberKey(),
  }));
}
