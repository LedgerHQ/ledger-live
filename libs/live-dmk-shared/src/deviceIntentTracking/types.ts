import type { DeviceFlowFailure } from "./deviceFlowFailure";

/**
 * Originating user intent that initiated the device flow.
 */
export type SourceFlow =
  | "send"
  | "receive"
  | "swap"
  | "buy/sell"
  | "earn"
  | "add_account"
  | "my_ledger"
  | "my_wallet"
  | "device_status"
  | "wallet_connect"
  | "wallet_api"
  | "onboarding"
  | "contacts"
  | "manage_assets"
  | "ledger_sync"
  | "governance"
  | "debug";

type ReservedDeviceIntentTrackingProperties = {
  sourceFlow?: never;
  deviceUxV2?: never;
  category?: never;
  name?: never;
  modelId?: never;
  transport?: never;
  matchedDevice?: never;
  subError?: never;
  subErrorCause?: never;
  failureType?: never;
  button?: never;
  refreshSource?: never;
  avoidDuplicates?: never;
  mandatory?: never;
};

/**
 * Caller-specific properties attached to every tracking event of a DIE flow.
 * DIE-owned properties are reserved so callers cannot overwrite them.
 */
export type DeviceIntentTrackingProperties = Record<string, string | number | boolean | undefined> &
  ReservedDeviceIntentTrackingProperties;

export type DeviceIntentTrackingContextValue = {
  sourceFlow: SourceFlow;
  analyticsProperties: DeviceIntentTrackingProperties;
  /** Reports the error screen currently displayed, or `null` once the flow leaves it. */
  reportFailure: (failure: DeviceFlowFailure | null) => void;
};
