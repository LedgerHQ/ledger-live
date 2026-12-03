import type { App18Identity } from "@domain/entity-agent-intent-identity";
import type {
  MemberCredentials,
  Trustchain,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18IdentityCleanupError, App18IdentityRestoreError } from "../errors";
import { isDefinitiveMembershipLoss } from "../internals/membershipLoss";
import { findOwnMember } from "../internals/ownMember";
import { assertMemberPermissions, assertStoredFor, sameId } from "../internals/storedIdentity";
import type { IdentityStorePort, RecoveredApp18Identity } from "../ports/identityStore";
import type { TrustchainPort } from "../ports/trustchain";

export type App18IdentityDependencies = {
  readonly store: IdentityStorePort;
  readonly trustchain: TrustchainPort;
};

export type ResolveApp18IdentityOptions = {
  /**
   * The root of the connected seed's Ledger Sync trustchain, when the app knows it. App-16 and
   * App-18 share one backend, so the same seed has the same root in both.
   */
  readonly ledgerSyncRootId?: string;
};

/**
 * Why a stored identity was thrown away: its record was unreadable, it is another seed's, or its
 * member was removed from the trustchain.
 */
export type DiscardedApp18Identity = "corrupt" | "other-seed" | "removed";

/**
 * `ready`: the stored identity still works, no device needed.
 * `device-step`: run the get-or-create device step with these credentials, then
 * `completeApp18Identity`. `discarded` is set when this call threw a stored identity away.
 */
export type ResolvedApp18Identity =
  | { readonly type: "ready"; readonly identity: App18Identity }
  | {
      readonly type: "device-step";
      readonly memberCredentials: MemberCredentials;
      readonly discarded?: DiscardedApp18Identity;
    };

/**
 * Runs one at a time with the device step and `completeApp18Identity`: a resolve during the device
 * step returns the same pending credentials and starts a second approval on the device.
 */
export async function resolveApp18Identity(
  dependencies: App18IdentityDependencies,
  options: ResolveApp18IdentityOptions = {},
): Promise<ResolvedApp18Identity> {
  const { store, trustchain } = dependencies;
  let { recovered, discarded } = await loadRecoveredIdentity(store);

  if (
    recovered?.status === "unverified" &&
    options.ledgerSyncRootId !== undefined &&
    !sameId(recovered.identity.trustchain.rootId, options.ledgerSyncRootId)
  ) {
    await store.clear();
    recovered = undefined;
    discarded = "other-seed";
  }

  if (recovered?.status === "unverified") {
    const ready = await restoreStoredIdentity(dependencies, recovered.identity);
    if (ready) return { type: "ready", identity: ready };
    // Like Ledger Sync after an ejection: a removed member comes back only with new credentials.
    await assertStoredFor(store, recovered.identity.memberCredentials);
    await store.clear();
    discarded = "removed";
  }
  if (recovered?.status === "pending") {
    return { type: "device-step", memberCredentials: recovered.memberCredentials };
  }

  const memberCredentials = await trustchain.initMemberCredentials();
  await store.savePending(memberCredentials);
  return {
    type: "device-step",
    memberCredentials,
    ...(discarded !== undefined && { discarded }),
  };
}

function isCorruptStoreError(error: unknown): boolean {
  return error instanceof Error && error.name === "IdentityStoreCorruptError";
}

async function loadRecoveredIdentity(
  store: IdentityStorePort,
): Promise<{ recovered?: RecoveredApp18Identity; discarded?: DiscardedApp18Identity }> {
  try {
    return { recovered: await store.load() };
  } catch (error) {
    if (!isCorruptStoreError(error)) throw error;
    try {
      await store.clear();
    } catch (cleanupCause) {
      throw new App18IdentityCleanupError(error, cleanupCause);
    }
    return { discarded: "corrupt" };
  }
}

/** The refreshed identity, or undefined when its member was removed from the trustchain. */
async function restoreStoredIdentity(
  { store, trustchain }: App18IdentityDependencies,
  identity: App18Identity,
): Promise<App18Identity | undefined> {
  let restored: Trustchain;
  let member: TrustchainMember;
  try {
    restored = await trustchain.restoreTrustchain(identity.trustchain, identity.memberCredentials);
    member = await findOwnMember(trustchain, restored, identity.memberCredentials);
  } catch (cause) {
    if (isDefinitiveMembershipLoss(cause)) return undefined;
    throw new App18IdentityRestoreError(cause);
  }
  assertMemberPermissions(member);

  const refreshed: App18Identity = {
    memberCredentials: identity.memberCredentials,
    trustchain: restored,
  };
  if (!isSameTrustchain(identity.trustchain, restored)) {
    await assertStoredFor(store, identity.memberCredentials);
    await store.saveComplete(refreshed);
  }
  return refreshed;
}

function isSameTrustchain(left: Trustchain, right: Trustchain): boolean {
  return (
    sameId(left.rootId, right.rootId) &&
    left.walletSyncEncryptionKey === right.walletSyncEncryptionKey &&
    left.applicationPath === right.applicationPath
  );
}
