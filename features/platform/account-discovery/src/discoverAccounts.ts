import type { Observable } from "rxjs";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountStatus } from "@domain/entity-account-status";
import type { AccountCandidate } from "./candidate";
import { discoverModes } from "./discoverAccounts.internals";
import type { DiscoveryHost } from "./host";
import { derivationModesOf } from "./internals/derivation/scan";
import type { ScanRules } from "./scanRules";

export type DiscoverOptions = ScanRules & {
  readonly currencyId: string;
};

export type DiscoveredAccount = {
  readonly descriptor: AccountDescriptor;
  readonly candidate: AccountCandidate;
  /** `used: false` for the first empty account of a mode, offered for the user to create; its gate tells an onboarding first (Canton, Concordium). */
  readonly status: AccountStatus;
};

/** The accounts of a currency, in the order of the legacy `scanAccounts` (see the README). */
export const discoverAccounts = (
  host: DiscoveryHost,
  { currencyId, ...rules }: DiscoverOptions,
): Observable<DiscoveredAccount> =>
  discoverModes(host, currencyId, rules, currency => derivationModesOf(currency, rules));
