import type { AccountUUID } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountModuleHost } from "@features/platform-account-source-coin-module";
import { fromLegacyAccount, type LegacyAccountIdentity } from "../../../account/accountDescriptor";

let sharedHost: AccountModuleHost | undefined;

/**
 * The app's account module host, which the account data source also reads: with it, the generic
 * bridge reads and writes the same stores, under the same lock. Without it, the bridge keeps its own.
 */
export function setAccountModuleHost(host: AccountModuleHost | undefined): void {
  sharedHost = host;
}

export function getSharedAccountModuleHost(): AccountModuleHost | undefined {
  return sharedHost;
}

/** The `AccountUUID` the account data layer keys this account on, `undefined` when no descriptor expresses it. */
export function accountUUIDOf(account: LegacyAccountIdentity): AccountUUID | undefined {
  try {
    return computeAccountUUID(fromLegacyAccount(account));
  } catch {
    return undefined;
  }
}
