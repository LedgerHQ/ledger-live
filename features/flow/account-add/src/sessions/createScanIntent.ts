import { defer, EMPTY, tap } from "rxjs";
import {
  discoveredAccountsCleared,
  discoveredAccountsRegistered,
  type AccountUUID,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { ScanRules, ScannedAccount } from "@features/platform-account-discovery";
import {
  discoverAccounts,
  registerDiscoveredAccounts,
  type DeriveAccount,
  type DiscoveredAccount,
  type ReadAccountExistence,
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
  readExistence,
  isHeld,
  dispatch,
  remembered,
  isCurrent,
  onItems,
  onFinished,
  onDisconnect,
}: {
  readonly currencyId: string;
  readonly rules: ScanRules | undefined;
  readonly derive: (connection: DeviceConnectionResult) => DeriveAccount;
  readonly readExistence: () => ReadAccountExistence;
  readonly isHeld: (accountUUID: AccountUUID) => boolean;
  readonly dispatch: DiscoveryDispatch;
  readonly remembered: Map<AccountUUID, DiscoveredAccount>;
  readonly isCurrent: () => boolean;
  readonly onItems: (items: readonly ScannedAccount[]) => void;
  readonly onFinished: (items: readonly ScannedAccount[], error?: unknown) => void;
  readonly onDisconnect?: (failure: unknown) => void;
}): ScanIntent {
  let settled = false;
  let result: readonly ScannedAccount[] | undefined;
  let error: unknown;
  const finish = (items: readonly ScannedAccount[], failure?: unknown) => {
    if (settled) return;
    settled = true;
    onFinished(items, failure);
  };

  const input: ScanAccountsIntentInput<ScannedAccount> = {
    startScan: connection => {
      if (!isCurrent()) return EMPTY;
      error = undefined;
      remembered.clear();
      dispatch(discoveredAccountsCleared());
      return defer(() =>
        discoverAccounts(
          { derive: derive(connection), readExistence: readExistence() },
          { ...rules, currencyId },
        ),
      ).pipe(
        tap(account => {
          if (!isCurrent()) return;
          remembered.set(computeAccountUUID(account.descriptor), account);
        }),
        registerDiscoveredAccounts(action => {
          if (!isCurrent()) return;
          dispatch(action);
        }, isHeld),
        tap({
          error: failure => {
            error = failure;
          },
        }),
      );
    },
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
        if (jobState.type === "scanning") onItems(jobState.items);
      },
      onJobComplete: () => {
        finish(result ?? [], error);
      },
      onJobError: failure => {
        if (isDeviceDisconnectedError(failure)) {
          onDisconnect?.(failure);
          return;
        }
        finish(result ?? [], failure);
      },
    },
  );
}
