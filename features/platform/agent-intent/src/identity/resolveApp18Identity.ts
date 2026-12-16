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
  /** The connected seed's Ledger Sync root, only when Ledger Sync runs on the same environment. */
  readonly ledgerSyncRootId?: string;
};

export type DiscardedApp18Identity = "corrupt" | "other-seed" | "removed";

export type App18DeviceStep = {
  readonly type: "device-step";
  readonly memberCredentials: MemberCredentials;
  readonly ledgerSyncRootId?: string;
  readonly discarded?: DiscardedApp18Identity;
};

export type ResolvedApp18Identity =
  | { readonly type: "ready"; readonly identity: App18Identity }
  | App18DeviceStep;

type StoredApp18Identity = {
  readonly identity?: App18Identity;
  readonly pending?: MemberCredentials;
  readonly discarded?: DiscardedApp18Identity;
};

export async function restoreApp18Identity(
  dependencies: App18IdentityDependencies,
  options: ResolveApp18IdentityOptions = {},
): Promise<App18Identity | undefined> {
  const { identity } = await readStoredIdentity(dependencies, options);
  return identity;
}

export async function resolveApp18Identity(
  dependencies: App18IdentityDependencies,
  options: ResolveApp18IdentityOptions = {},
): Promise<ResolvedApp18Identity> {
  const { ledgerSyncRootId } = options;
  const ledgerSync = ledgerSyncRootId !== undefined && { ledgerSyncRootId };
  const { identity, pending, discarded } = await readStoredIdentity(dependencies, options);
  if (identity) return { type: "ready", identity };
  if (pending) return { type: "device-step", memberCredentials: pending, ...ledgerSync };

  const memberCredentials = await dependencies.trustchain.initMemberCredentials();
  await dependencies.store.savePending(memberCredentials);
  return {
    type: "device-step",
    memberCredentials,
    ...ledgerSync,
    ...(discarded !== undefined && { discarded }),
  };
}

async function readStoredIdentity(
  dependencies: App18IdentityDependencies,
  { ledgerSyncRootId }: ResolveApp18IdentityOptions,
): Promise<StoredApp18Identity> {
  const { store } = dependencies;
  let { recovered, discarded } = await loadRecoveredIdentity(store);

  if (
    recovered?.status === "unverified" &&
    ledgerSyncRootId !== undefined &&
    !sameId(recovered.identity.trustchain.rootId, ledgerSyncRootId)
  ) {
    await store.clear(recovered.identity.memberCredentials);
    recovered = undefined;
    discarded = "other-seed";
  }

  if (recovered?.status === "unverified") {
    const ready = await restoreStoredIdentity(dependencies, recovered.identity);
    if (ready) return { identity: ready };
    // Like Ledger Sync after an ejection: a removed member comes back only with new credentials.
    await store.clear(recovered.identity.memberCredentials);
    discarded = "removed";
  }
  if (recovered?.status === "pending") return { pending: recovered.memberCredentials };
  return discarded === undefined ? {} : { discarded };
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
    await clearCorruptRecord(store, error);
    return { discarded: "corrupt" };
  }
}

async function clearCorruptRecord(store: IdentityStorePort, corruption: unknown): Promise<void> {
  try {
    await store.clear("corrupt");
  } catch (error) {
    throw new App18IdentityCleanupError(corruption, error);
  }
}

/** Undefined when the member was removed from the trustchain. */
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

  // The SDK returns only the fields it knows: keep the ones the stored record holds besides.
  const refreshed: App18Identity = {
    memberCredentials: identity.memberCredentials,
    trustchain: { ...identity.trustchain, ...restored },
  };
  await assertStoredFor(store, identity.memberCredentials);
  if (!isSameTrustchain(identity.trustchain, restored)) await store.saveComplete(refreshed);
  return refreshed;
}

function isSameTrustchain(left: Trustchain, right: Trustchain): boolean {
  return (
    sameId(left.rootId, right.rootId) &&
    left.walletSyncEncryptionKey === right.walletSyncEncryptionKey &&
    left.applicationPath === right.applicationPath
  );
}
