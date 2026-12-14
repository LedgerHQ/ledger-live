import type { EarnPositionStatus } from "@domain/entity-earn-position";
import type { StakePositionChainNotice, StakePositionSnapshot, StakePositionState } from "../types";
import { EXIT_ACTION_BY_STATE } from "./productRules";

export const STAKE_POSITION_MAX_DATA_AGE_MS = 60_000;

const DISPLAYED_STATE = {
  activated: "active",
  activating: "activating",
  deactivating: "deactivating",
  deactivated: "inactive",
  archived: null,
  unknown: null,
} as const satisfies Record<EarnPositionStatus, StakePositionState | null>;

export function toDisplayedState(status: EarnPositionStatus): StakePositionState | null {
  return DISPLAYED_STATE[status];
}

export function isStatusConsistent(
  status: EarnPositionStatus,
  chainState: StakePositionState,
): boolean {
  return toDisplayedState(status) === chainState;
}

export function getPositionNotice({
  state,
  canStake,
  canWithdraw,
}: StakePositionSnapshot): StakePositionChainNotice | null {
  if (state === "deactivating") return "deactivating";
  const action = EXIT_ACTION_BY_STATE[state];
  const isControlledElsewhere =
    (action === "deactivate" && !canStake) || (action === "withdraw" && !canWithdraw);
  return isControlledElsewhere ? "missingAuthority" : null;
}
