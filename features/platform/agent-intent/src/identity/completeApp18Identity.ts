import type { App18Identity } from "@domain/entity-agent-intent-identity";
import type { MemberCredentials, TrustchainResult } from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18IdentitySeedMismatchError } from "../errors";
import { findOwnMember } from "../internals/ownMember";
import { assertMemberPermissions, assertStoredFor, sameId } from "../internals/storedIdentity";
import type { App18IdentityDependencies } from "./resolveApp18Identity";

export type CompleteApp18IdentityInput = {
  readonly memberCredentials: MemberCredentials;
  readonly result: Pick<TrustchainResult, "trustchain">;
  /** The same `ledgerSyncRootId` as given to `resolveApp18Identity`. */
  readonly ledgerSyncRootId?: string;
};

/**
 * Saves the identity once the device step succeeded, for the credentials `resolveApp18Identity`
 * returned: `App18IdentityStaleError` when the store no longer holds them. It refuses a member
 * without exactly KEY_READER | KEY_CREATOR and keeps the credentials. When the device joined
 * another seed's trustchain, the credentials are cleared: that trustchain holds them now.
 */
export async function completeApp18Identity(
  { store, trustchain }: App18IdentityDependencies,
  { memberCredentials, result, ledgerSyncRootId }: CompleteApp18IdentityInput,
): Promise<App18Identity> {
  await assertStoredFor(store, memberCredentials);

  if (ledgerSyncRootId !== undefined && !sameId(result.trustchain.rootId, ledgerSyncRootId)) {
    await store.clear();
    throw new App18IdentitySeedMismatchError();
  }

  const restored = await trustchain.restoreTrustchain(result.trustchain, memberCredentials);
  assertMemberPermissions(await findOwnMember(trustchain, restored, memberCredentials));

  const identity: App18Identity = { memberCredentials, trustchain: restored };
  await assertStoredFor(store, memberCredentials);
  await store.saveComplete(identity);
  return identity;
}
