import type {
  DeviceConnectionResult,
  Intent,
  IntentDefinition,
  IntentPlatformDefinition,
} from "@features/platform-device-intent";
import type {
  TrustchainDeviceCallbacks,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import type { CreateSessionSdk } from "../../session";
import type { LedgerSyncJobState } from "../../jobState";
import type { LedgerSyncResultOrder } from "../../ledgerSyncResultOrder";

export type TrustchainSession = Readonly<{
  sdk: TrustchainSDK;
  deviceId: string;
  callbacks: TrustchainDeviceCallbacks;
  connection: DeviceConnectionResult;
}>;

export type TrustchainSessionIntentInput = Readonly<{
  createSessionSdk: CreateSessionSdk;
  resultOrder: LedgerSyncResultOrder;
  run: (session: TrustchainSession) => Promise<void>;
}>;

export type TrustchainSessionJobState = LedgerSyncJobState;

export type TrustchainSessionIntentDefinition = IntentDefinition<
  TrustchainSessionJobState,
  TrustchainSessionIntentInput
>;

export type TrustchainSessionIntentPlatformDefinition<ExtraProps = undefined> =
  IntentPlatformDefinition<TrustchainSessionJobState, TrustchainSessionIntentInput, ExtraProps>;

export type TrustchainSessionIntent<ExtraProps = undefined> = Intent<
  TrustchainSessionJobState,
  TrustchainSessionIntentInput,
  ExtraProps
>;
