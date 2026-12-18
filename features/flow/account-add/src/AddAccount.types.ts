import type { ReactNode } from "react";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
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

export type ConnectedAddAccountDevice = Pick<AddAccountDevice, "modelId" | "transport">;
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
  readonly onAlreadyEmpty?: (account: AccountDescriptor) => void;
  readonly derive: (connection: DeviceConnectionResult) => DeriveAccount;
  readonly complete: (connection: DeviceConnectionResult) => CompleteAccounts;
  readonly needsCompletion: NeedsCompletion;
  readonly add: (accounts: readonly SelectedDiscoveredAccount[]) => Promise<void>;
  readonly Executor: AddAccountExecutor<SetupInput, Flow>;
  readonly buildSetupInput: () => Promise<SetupInput>;
  readonly scanRules?: () => ScanRules;
  /** Reads the balance of a found account the wallet does not hold yet; the signal aborts when the scan restarts or the flow closes. A row stays hidden until its read ends, and Continue waits for the selected rows. */
  readonly readBalance?: (descriptor: AccountDescriptor, signal: AbortSignal) => Promise<string>;
  readonly device?: AddAccountDevice;
  readonly toDevice?: (connection: DeviceConnectionResult) => ConnectedAddAccountDevice;
  readonly isToken?: boolean;
  readonly lock?: ReactNode;
  readonly deviceConnectionParams?: DeviceConnectionParams;
};
