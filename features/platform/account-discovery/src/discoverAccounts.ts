import type { Observable } from "rxjs";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { AccountCandidate } from "./candidate";
import { discoverModes } from "./discoverAccounts.internals";
import type { DiscoveryHost } from "./host";
import type { ScanRules } from "./scanRules";

export type DiscoverOptions = ScanRules & {
  readonly currencyId: string;
};

export type DiscoveredAccount = {
  readonly descriptor: AccountDescriptor;
  readonly candidate: AccountCandidate;
  /** `used: false` for the first empty account of a mode, offered for the user to create. */
  readonly existence: AccountExistence;
};

/** The accounts of a currency, in the order of the legacy `scanAccounts` (see the README). */
export function discoverAccounts(
  host: DiscoveryHost,
  options: DiscoverOptions,
): Observable<DiscoveredAccount> {
  return discoverModes(host, options);
}
