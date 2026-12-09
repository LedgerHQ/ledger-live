import type { EarnPositions } from "@domain/entity-earn-position";
import { findStakePositionRow } from "./logic/stakePositionData";
import type { StakePositionExitAction, StakePositionTransaction } from "./types";

export const TRANSACTED_WINDOW_MS = 10 * 60_000;
// A fresh read is a synchronous provider call on the backend.
export const POLL_INTERVAL_MS = 5_000;
export const POLL_TIMEOUT_MS = 60_000;
export const STALE_REREAD_DELAY_MS = 5_000;

const FORGET_TRANSACTION_AFTER_MS = TRANSACTED_WINDOW_MS + POLL_TIMEOUT_MS;

export type StakePositionKey = Pick<StakePositionTransaction, "ownerAddress" | "positionId">;

export type TransactedPosition = Readonly<{ action: StakePositionExitAction; at: number }>;

const transactions = new Map<string, TransactedPosition>();
const forgetTimers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

export const positionKeyOf = ({ ownerAddress, positionId }: StakePositionKey) =>
  `${ownerAddress}:${positionId}`;

export const getStakePositionTransaction = (key: string) => transactions.get(key);

export function subscribeToStakePositionTransactions(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isWithinTransactedWindow({ at }: TransactedPosition, now: number): boolean {
  return now - at <= TRANSACTED_WINDOW_MS;
}

function setBackgroundTimeout(callback: () => void, delayMs: number) {
  const timer = setTimeout(callback, delayMs);
  const handle: unknown = timer;
  if (typeof handle === "object" && handle !== null && "unref" in handle) {
    if (typeof handle.unref === "function") handle.unref();
  }
  return timer;
}

function notifyListeners() {
  listeners.forEach(listener => listener());
}

function forgetTransaction(key: string): boolean {
  clearTimeout(forgetTimers.get(key));
  forgetTimers.delete(key);
  return transactions.delete(key);
}

export function recordStakePositionTransaction(
  { action, ...position }: StakePositionTransaction,
  at: number,
) {
  const key = positionKeyOf(position);
  forgetTransaction(key);
  transactions.set(key, { action, at });
  forgetTimers.set(
    key,
    setBackgroundTimeout(() => {
      forgetTransaction(key);
      notifyListeners();
    }, FORGET_TRANSACTION_AFTER_MS),
  );
  notifyListeners();
}

export function clearStakePositionTransaction(position: StakePositionKey) {
  if (forgetTransaction(positionKeyOf(position))) notifyListeners();
}

export function showsStakePositionTransaction(
  action: StakePositionExitAction,
  positions: EarnPositions,
  positionId: string,
): boolean {
  const row = findStakePositionRow(positions, positionId);
  if (row.kind === "duplicate") return false;
  if (action === "deactivate") {
    return (
      row.kind === "one" &&
      (row.position.status === "deactivating" || row.position.status === "deactivated")
    );
  }
  if (row.kind === "none") return positions.failures.length === 0 && !positions.isStale;
  return row.position.status === "archived";
}
