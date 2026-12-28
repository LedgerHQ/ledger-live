import { useEffect } from "react";
import { track } from "@shared/analytics";
import type { ZcashAccount } from "@ledgerhq/coin-zcash/types";
import type { AccountId } from "@ledgerhq/types-live";
import { useSelector } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";

export const ZCASH_PRIVATE_BALANCE_ENABLED = "zcash_private_balance_enabled";
export const ZCASH_PRIVATE_BALANCE_ENABLE_FAILED = "zcash_private_balance_enable_failed";
export const ZCASH_PRIVATE_BALANCE_FIRST_SYNC_COMPLETED =
  "zcash_private_balance_first_sync_completed";
export const ZCASH_PRIVATE_BALANCE_FIRST_SYNC_FAILED = "zcash_private_balance_first_sync_failed";

export type EnableFailureReason = "user_refused" | "device_error" | "app_error" | "unknown";

// Only `error.name` is reported: the message may carry device or transport detail.
const DEVICE_ERROR_NAMES = new Set([
  "DisconnectedDevice",
  "DisconnectedDeviceDuringOperation",
  "LockedDeviceError",
  "CantOpenDevice",
  "BluetoothRequired",
  "TransportWebUSBGestureRequired",
  "TransportInterfaceNotAvailable",
  "PeerRemovedPairing",
  "PairingFailed",
  "TransportRaceCondition",
]);

const APP_ERROR_NAMES = new Set([
  "WrongAppForCurrency",
  "UpdateYourApp",
  "FirmwareOrAppUpdateRequired",
  "UnsupportedV6SourceTransaction",
]);

export function getEnableFailureReason(error: unknown): EnableFailureReason {
  const name = (error as { name?: unknown } | null | undefined)?.name;
  if (typeof name !== "string") return "unknown";
  if (name === "UserRefusedOnDevice") return "user_refused";
  if (DEVICE_ERROR_NAMES.has(name)) return "device_error";
  if (APP_ERROR_NAMES.has(name)) return "app_error";
  return "unknown";
}

export type DurationBucket = "under_5m" | "5m_30m" | "30m_2h" | "2h_6h" | "over_6h";

const MINUTE_MS = 60_000;

export function getDurationBucket(ms: number): DurationBucket {
  if (ms < 5 * MINUTE_MS) return "under_5m";
  if (ms < 30 * MINUTE_MS) return "5m_30m";
  if (ms < 120 * MINUTE_MS) return "30m_2h";
  if (ms < 360 * MINUTE_MS) return "2h_6h";
  return "over_6h";
}

const pendingFirstSync = new Map<AccountId, number>();

export function markPrivateBalanceEnabled(accountId: AccountId, now = Date.now()) {
  pendingFirstSync.set(accountId, now);
}

function reportFirstSyncFailed(accountId: AccountId, enabledAt: number, now: number) {
  track(ZCASH_PRIVATE_BALANCE_FIRST_SYNC_FAILED, {
    currency: "zcash",
    durationBucket: getDurationBucket(now - enabledAt),
    reason: "sync_error",
  });
  pendingFirstSync.delete(accountId);
}

export function markFirstSyncFailed(accountId: AccountId, now = Date.now()) {
  const enabledAt = pendingFirstSync.get(accountId);
  if (enabledAt !== undefined) reportFirstSyncFailed(accountId, enabledAt, now);
}

export function useZcashFirstSyncTracking() {
  const accounts = useSelector(accountsSelector);

  useEffect(() => {
    if (pendingFirstSync.size === 0) return;
    const now = Date.now();
    for (const [accountId, enabledAt] of pendingFirstSync) {
      const account = accounts.find(a => a.id === accountId) as ZcashAccount | undefined;
      if (!account) {
        pendingFirstSync.delete(accountId);
        continue;
      }
      const { syncState, lastSyncError } = account.privateInfo ?? {};
      if (syncState === "complete") {
        track(ZCASH_PRIVATE_BALANCE_FIRST_SYNC_COMPLETED, {
          currency: "zcash",
          durationBucket: getDurationBucket(now - enabledAt),
        });
        pendingFirstSync.delete(accountId);
      } else if (syncState === "stopped" && lastSyncError) {
        reportFirstSyncFailed(accountId, enabledAt, now);
      }
    }
  }, [accounts]);
}

export function ZcashFirstSyncTracking(): null {
  useZcashFirstSyncTracking();
  return null;
}
