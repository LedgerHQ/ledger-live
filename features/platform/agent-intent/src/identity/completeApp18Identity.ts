import type { App18Identity } from "@domain/entity-agent-intent-identity";
import type { TrustchainResult } from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18IdentitySeedMismatchError } from "../errors";
import { findOwnMember } from "../internals/ownMember";
import { assertMemberPermissions, assertStoredFor, sameId } from "../internals/storedIdentity";
import type { App18DeviceStep, App18IdentityDependencies } from "./resolveApp18Identity";

export type CompleteApp18IdentityInput = {
  readonly deviceStep: Pick<App18DeviceStep, "memberCredentials" | "ledgerSyncRootId">;
  readonly result: Pick<TrustchainResult, "trustchain">;
};

export async function completeApp18Identity(
  { store, trustchain }: App18IdentityDependencies,
  { deviceStep, result }: CompleteApp18IdentityInput,
): Promise<App18Identity> {
  const { memberCredentials, ledgerSyncRootId } = deviceStep;
  await assertStoredFor(store, memberCredentials);

  if (ledgerSyncRootId !== undefined && !sameId(result.trustchain.rootId, ledgerSyncRootId)) {
    await store.clear(memberCredentials);
    throw new App18IdentitySeedMismatchError();
  }

  const restored = await trustchain.restoreTrustchain(result.trustchain, memberCredentials);
  assertMemberPermissions(await findOwnMember(trustchain, restored, memberCredentials));

  const identity: App18Identity = { memberCredentials, trustchain: restored };
  await assertStoredFor(store, memberCredentials);
  await store.saveComplete(identity);
  return identity;
}
