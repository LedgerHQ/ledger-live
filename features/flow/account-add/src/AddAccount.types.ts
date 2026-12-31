import type { ComponentType, ReactNode } from "react";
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
import type { CannotAddReason, SelectedDiscoveredAccount } from "./logic/addAccountPlan";

export type { CannotAddReason, SelectedDiscoveredAccount };

export type AddAccountContinueVariant = "share-view-key";

/** `balance` is in the currency's smallest unit. */
export type AddAccountReading = Readonly<{ address: string; balance: string }>;

export type AddAccountFigures = Readonly<{
  address: string;
  amount: string;
  countervalue?: string;
}>;

/** What `add` reports when it did not add every account it was given, e.g. a family modal adds them later. */
export type AddAccountResult = Readonly<{ added: number }>;

export type AddAccountExecutor<SetupInput, Flow extends string> = <
  JobState,
  Input,
  ExtraProps,
  Result,
>(
  props: {
    sourceFlow: Flow;
    hidden?: boolean;
  } & DeviceIntentSessionExecutorProps<JobState, Input, ExtraProps, SetupInput, Result>,
) => ReactNode;

export type AddAccountFlowProps<SetupInput, Flow extends string> = {
  readonly currency: CryptoCurrency;
  readonly sourceFlow: Flow;
  readonly onComplete: (accounts: readonly SelectedDiscoveredAccount[]) => void;
  readonly onCancel: () => void;
  readonly onAlreadyEmpty?: (account: AccountDescriptor) => void;
  /** Takes over a scan that failed or found nothing to add; `reason` is set when the app should track the cannot add page. */
  readonly onCannotAdd?: (message: string, reason?: CannotAddReason) => void;
  readonly derive: (connection: DeviceConnectionResult) => DeriveAccount;
  readonly complete: (connection: DeviceConnectionResult) => CompleteAccounts;
  readonly needsCompletion: NeedsCompletion;
  readonly add: (
    accounts: readonly SelectedDiscoveredAccount[],
  ) => Promise<AddAccountResult | void>;
  readonly Executor: AddAccountExecutor<SetupInput, Flow>;
  readonly buildSetupInput: () => Promise<SetupInput>;
  readonly scanRules?: () => ScanRules;
  /** Reads a found account the wallet does not hold yet; the signal aborts when the flow closes. A row stays hidden until its read ends, and Confirm waits for the selected rows. */
  readonly readAccount?: (
    descriptor: AccountDescriptor,
    signal: AbortSignal,
  ) => Promise<AddAccountReading>;
  readonly formatAccount?: (reading: AddAccountReading) => AddAccountFigures;
  /** Opens the app's name editor for a found account; rows offer an edit action when provided. */
  readonly editAccountName?: (name: string, onRename: (name: string) => void) => void;
  readonly device?: AddAccountDevice;
  readonly toDevice?: (connection: DeviceConnectionResult) => ConnectedAddAccountDevice;
  readonly isToken?: boolean;
  readonly lock?: ReactNode;
  readonly scanningBackground?: ReactNode;
  readonly onPageVisibleChange?: (visible: boolean) => void;
  readonly deviceConnectionParams?: DeviceConnectionParams;
  /** Screen shown once the device is connected and before the scan starts; allowing it starts the scan. */
  readonly ConnectedIntro?: ComponentType<{ onAllow: () => void; onCancel: () => void }>;
  /** What the continue button commits to; the plain "Confirm" when absent. */
  readonly continueVariant?: AddAccountContinueVariant;
};
