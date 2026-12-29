import { DEFAULT_ZCASH_PRIVATE_INFO, ZCASH_ACTIVATION_DATE } from "@ledgerhq/coin-zcash/constants";
import type { ZcashPrivateInfo } from "@ledgerhq/coin-zcash/network/types";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function localToday(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// A date-only ISO string parses as UTC, so a real calendar date round-trips unchanged.
function isCalendarDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isInvalidBirthday(value: string, today: string): boolean {
  return !isCalendarDate(value) || new Date(value) < ZCASH_ACTIVATION_DATE || value > today;
}

export function isCostlyBirthday(birthday: string, today: string, syncFromZero: boolean): boolean {
  return syncFromZero || birthday < today;
}

export function buildActivatedPrivateInfo(
  existing: ZcashPrivateInfo | undefined,
  {
    ufvk,
    birthday,
    shieldedAddress,
    startSyncNow,
  }: { ufvk: string; birthday: string; shieldedAddress: string | null; startSyncNow: boolean },
): ZcashPrivateInfo {
  return {
    ...(existing ?? DEFAULT_ZCASH_PRIVATE_INFO),
    ufvk,
    birthday,
    shieldedAddress,
    syncState: startSyncNow ? "ready" : "stopped",
    lastSyncError: null,
  };
}
