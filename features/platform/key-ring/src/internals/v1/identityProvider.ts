import type { IdentityProvider } from "@ledgerhq/auth";
import { LkrpIdentityProvider } from "@ledgerhq/ledger-key-ring-protocol";
import type { RuntimeParts } from "../runtime";

/**
 * The v1 identity provider: `LkrpIdentityProvider` signs with the raw member key and attests the
 * key tree, both from the one snapshot `readIdentity` returns at each authentication.
 */
export function createV1IdentityProvider(
  readIdentity: RuntimeParts["readIdentity"],
): IdentityProvider {
  return new LkrpIdentityProvider(readIdentity);
}
