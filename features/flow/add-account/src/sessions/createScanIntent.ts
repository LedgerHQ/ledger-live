import { tap } from "rxjs";
import {
  discoveredAccountsCleared,
  discoveredAccountsRegistered,
  type AccountUUID,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { ScanRules } from "@domain/entity-derivation";
import type { ScannedAccount } from "@features/platform-account-discovery";
import {
  discoverAccounts,
  registerDiscoveredAccounts,
  type DeriveAccount,
  type DiscoveredAccount,
  type ReadAccountStatus,
} from "@features/platform-account-discovery/descriptor";
import {
  createIntent,
  isDeviceDisconnectedError,
  type DeviceConnectionResult,
  type Intent,
} from "@features/platform-device-intent";
import {
  createScanAccountsIntentDefinition,
  type ScanAccountsIntentInput,
  type ScanAccountsIntentJobState,
  type ScanAccountsIntentResult,
} from "@features/platform-intent-scan-accounts";
import { ScanAccountsIntentView } from "./ScanAccountsIntentView";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";

type JobState = ScanAccountsIntentJobState<ScannedAccount>;

export type ScanIntent = Intent<
  JobState,
  ScanAccountsIntentInput<ScannedAccount>,
  ScanAccountsIntentExtra,
  ScanAccountsIntentResult<ScannedAccount>
>;

export type DiscoveryDispatch = (
  action:
    | ReturnType<typeof discoveredAccountsCleared>
    | ReturnType<typeof discoveredAccountsRegistered>,
) => void;

export function createScanIntent({
  currencyId,
  rules,
  derive,
  readStatus,
  isHeld,
  dispatch,
  remembered,
  onItems,
  onFinished,
}: {
  readonly currencyId: string;
  readonly rules: ScanRules | undefined;
  readonly derive: (connection: DeviceConnectionResult) => DeriveAccount;
  readonly readStatus: () => ReadAccountStatus;
  readonly isHeld: (accountUUID: AccountUUID) => boolean;
  readonly dispatch: DiscoveryDispatch;
  readonly remembered: Map<AccountUUID, DiscoveredAccount>;
  readonly onItems: (items: readonly ScannedAccount[]) => void;
  readonly onFinished: (items: readonly ScannedAccount[], error?: unknown) => void;
}): ScanIntent {
  const input: ScanAccountsIntentInput<ScannedAccount> = {
    startScan: connection => {
      remembered.clear();
      dispatch(discoveredAccountsCleared());
      return discoverAccounts(
        { derive: derive(connection), readStatus: readStatus() },
        { ...rules, currencyId },
      ).pipe(
        tap(account => {
          remembered.set(computeAccountUUID(account.descriptor), account);
        }),
        registerDiscoveredAccounts(dispatch, isHeld),
      );
    },
  };

  let settled = false;
  let result: readonly ScannedAccount[] | undefined;
  let error: unknown;
  const finish = (items: readonly ScannedAccount[], failure?: unknown) => {
    if (settled) return;
    settled = true;
    onFinished(items, failure);
  };

  return createIntent(
    {
      ...createScanAccountsIntentDefinition<ScannedAccount>(),
      component: ScanAccountsIntentView,
    },
    input,
    {
      onResult: items => {
        result = items;
      },
      onJobStateChanged: (jobState: JobState) => {
        if (jobState.type === "scanning") {
          onItems(jobState.items);
          return;
        }
        if (jobState.type === "error") error = jobState.error;
      },
      onJobComplete: () => {
        finish(result ?? [], error);
      },
      onJobError: failure => {
        if (isDeviceDisconnectedError(failure)) return;
        finish(result ?? [], failure);
      },
    },
  );
}
