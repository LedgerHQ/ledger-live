import { track } from "@shared/analytics";
import { LedgerSyncAnalyticsEvent } from "./internals/analytics";
import type { LedgerSyncFlowProperties, LedgerSyncRejectedOnDeviceProperties } from "./types";

/**
 * Tracks that this instance joined a key tree. The app passes its `flow` property.
 *
 * @example
 * ```ts
 * trackLedgerSyncActivated({ flow: trackingFlow });
 * ```
 */
export function trackLedgerSyncActivated(properties: LedgerSyncFlowProperties): void {
  void track(LedgerSyncAnalyticsEvent.activated, properties);
}

/**
 * Tracks that the user refused a Ledger Sync request on the device.
 *
 * @example
 * ```ts
 * trackLedgerSyncRejectedOnDevice({
 *   modelId: device.modelId,
 *   connectionType: device.wired ? CONNECTION_TYPES.USB : CONNECTION_TYPES.BLE,
 * });
 * ```
 */
export function trackLedgerSyncRejectedOnDevice({
  modelId,
  connectionType,
}: LedgerSyncRejectedOnDeviceProperties): void {
  void track(LedgerSyncAnalyticsEvent.rejectedOnDevice, {
    page: "Ledger Sync",
    modelId,
    connectionType,
  });
}
