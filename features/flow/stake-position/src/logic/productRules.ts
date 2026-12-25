import type {
  StakePositionChainNotice,
  StakePositionExitAction,
  StakePositionNotice,
  StakePositionSnapshot,
  StakePositionState,
} from "../types";

export const EXIT_ACTION_BY_STATE = {
  active: "deactivate",
  activating: "deactivate",
  deactivating: null,
  inactive: "withdraw",
} as const satisfies Record<StakePositionState, StakePositionExitAction | null>;

export const EARN_MORE_STATES: ReadonlySet<StakePositionState> = new Set(["active", "activating"]);

/** A deactivated position can be delegated again: the host runs that flow, the dialog only offers it. */
export const REACTIVATE_STATES: ReadonlySet<StakePositionState> = new Set(["inactive"]);

export const APY_ROW_STATES: ReadonlySet<StakePositionState> = new Set([
  "active",
  "activating",
  "deactivating",
  "inactive",
]);

export const SHOWS_ZERO_RATE = false;

export const SHOWS_INITIAL_DEPOSIT = true;

export const CONFIRM_AMOUNT = {
  deactivate: "amount",
  withdraw: "withdrawableAmount",
} as const satisfies Record<
  StakePositionExitAction,
  keyof Pick<StakePositionSnapshot, "amount" | "withdrawableAmount">
>;

export const UNKNOWN_STATUS_READS_AS: "notFound" | "error" = "notFound";

export const STALE_SHOWS_UPDATING = true;

export const EXIT_WAITS_FOR_POLLING = true;

export function selectNotice({
  isPolling,
  chainNotice,
  isOutOfDate,
}: Readonly<{
  isPolling: boolean;
  chainNotice: StakePositionChainNotice | null;
  isOutOfDate: boolean;
}>): StakePositionNotice | null {
  if (isPolling) return "updating";
  if (chainNotice !== null) return chainNotice;
  return isOutOfDate ? "updating" : null;
}
