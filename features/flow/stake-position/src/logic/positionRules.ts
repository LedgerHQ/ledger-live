import type {
  StakePositionChainExit,
  StakePositionExitAction,
  StakePositionSnapshot,
} from "../types";
import { getPositionNotice, STAKE_POSITION_MAX_DATA_AGE_MS } from "./positionRules.internals";
import { CONFIRM_AMOUNT, EXIT_ACTION_BY_STATE } from "./productRules";

export const STAKE_POSITION_SYNC_WAIT_MS = 20_000;

export function getExitAction({
  state,
  canStake,
  canWithdraw,
  withdrawableAmount,
}: StakePositionSnapshot): StakePositionExitAction | null {
  const action = EXIT_ACTION_BY_STATE[state];
  if (action === "deactivate") return canStake ? action : null;
  if (action === "withdraw") return canWithdraw && withdrawableAmount > 0n ? action : null;
  return null;
}

export function getExitAmount(
  snapshot: StakePositionSnapshot,
  action: StakePositionExitAction,
): bigint {
  return snapshot[CONFIRM_AMOUNT[action]];
}

export function toChainExit(
  snapshot: StakePositionSnapshot,
  isPending: boolean,
): StakePositionChainExit {
  return {
    state: snapshot.state,
    action: getExitAction(snapshot),
    notice: getPositionNotice(snapshot),
    isPending,
  };
}

export function isPositionDataStale(lastSyncTime: number, now: number): boolean {
  return now - lastSyncTime > STAKE_POSITION_MAX_DATA_AGE_MS;
}
