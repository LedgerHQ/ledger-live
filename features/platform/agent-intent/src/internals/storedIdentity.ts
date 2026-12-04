import type { MemberCredentials, TrustchainMember } from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18IdentityStaleError, App18MemberPermissionsError } from "../errors";
import type { IdentityStorePort } from "../ports/identityStore";
import { APP_18_MEMBER_PERMISSIONS } from "./constants";

export function sameId(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

/** Rejects with `App18IdentityStaleError` when the store no longer holds these credentials. */
export async function assertStoredFor(
  store: IdentityStorePort,
  memberCredentials: MemberCredentials,
): Promise<void> {
  const recovered = await store.load();
  const stored =
    recovered?.status === "pending"
      ? recovered.memberCredentials
      : recovered?.identity.memberCredentials;
  if (stored === undefined || !sameId(stored.pubkey, memberCredentials.pubkey)) {
    throw new App18IdentityStaleError();
  }
}

export function assertMemberPermissions(member: TrustchainMember): void {
  if (member.permissions !== APP_18_MEMBER_PERMISSIONS) {
    throw new App18MemberPermissionsError(member.permissions, APP_18_MEMBER_PERMISSIONS);
  }
}
