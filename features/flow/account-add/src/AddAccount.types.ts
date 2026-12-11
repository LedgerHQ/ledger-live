import type { ReactNode } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { ScanRules } from "@features/platform-account-discovery";
import type {
  CompleteAccounts,
  DeriveAccount,
  NeedsCompletion,
} from "@features/platform-account-discovery/descriptor";
import type {
  DeviceConnectionParams,
  DeviceConnectionResult,
} from "@features/platform-device-intent";
import type { DeviceIntentSessionExecutorProps } from "@features/platform-device-intent-session";
import type { AddAccountDevice } from "./logic/addAccountOperation";
import type { SelectedDiscoveredAccount } from "./logic/addAccountPlan";

export type { SelectedDiscoveredAccount };

export type LeaveTrigger = "close" | "back";

export type AddAccountExecutor<SetupInput, Flow extends string> = <
  JobState,
  Input,
  ExtraProps,
  Result,
>(
  props: { sourceFlow: Flow } & DeviceIntentSessionExecutorProps<
    JobState,
    Input,
    ExtraProps,
    SetupInput,
    Result
  >,
) => ReactNode;

export type AddAccountFlowProps<SetupInput, Flow extends string> = {
  readonly currency: CryptoCurrency;
  readonly sourceFlow: Flow;
  readonly onComplete: (accounts: readonly SelectedDiscoveredAccount[]) => void;
  readonly onCancel: (trigger: LeaveTrigger) => void;
  readonly derive: (connection: DeviceConnectionResult) => DeriveAccount;
  readonly complete: (connection: DeviceConnectionResult) => CompleteAccounts;
  readonly needsCompletion: NeedsCompletion;
  readonly add: (accounts: readonly SelectedDiscoveredAccount[]) => Promise<void>;
  readonly Executor: AddAccountExecutor<SetupInput, Flow>;
  readonly buildSetupInput: () => Promise<SetupInput>;
  readonly scanRules?: () => ScanRules;
  /** A row stays hidden until its balance read finishes. */
  readonly awaitBalance?: boolean;
  readonly device?: AddAccountDevice;
  readonly isToken?: boolean;
  readonly lock?: ReactNode;
  readonly deviceConnectionParams?: DeviceConnectionParams;
};
