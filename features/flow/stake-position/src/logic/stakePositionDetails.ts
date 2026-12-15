import type { EarnPosition } from "@domain/entity-earn-position";
import type { StakePositionDetailsProps } from "../components/StakePositionDetails/StakePositionDetails.types";
import type {
  ReadyStakePositionData,
  StakePositionChainExit,
  StakePositionFormatter,
  StakePositionRate,
  StakePositionState,
} from "../types";
import { middleEllipsis } from "./display";
import { isStatusConsistent } from "./positionRules.internals";
import {
  APY_ROW_STATES,
  EARN_MORE_STATES,
  EXIT_WAITS_FOR_POLLING,
  REACTIVATE_STATES,
  SHOWS_INITIAL_DEPOSIT,
  SHOWS_ZERO_RATE,
  STALE_SHOWS_UPDATING,
  selectNotice,
} from "./productRules";

export type StakePositionDetailsData = Pick<
  StakePositionDetailsProps,
  | "status"
  | "totalRewards"
  | "rewardsHeadline"
  | "currentBalance"
  | "initialDepositCrypto"
  | "initialDepositFiat"
  | "apy"
  | "validator"
  | "exitAction"
  | "isExitActionPending"
  | "notice"
  | "showEarnMore"
  | "showReactivate"
>;

function validatorOf({ validatorName, validatorAddress, validatorLogoUrl }: EarnPosition) {
  const name =
    validatorName ?? (validatorAddress === "" ? undefined : middleEllipsis(validatorAddress));
  return name === undefined ? undefined : { name, imageUrl: validatorLogoUrl };
}

export function getStakePositionValidatorName(position: EarnPosition): string {
  return validatorOf(position)?.name ?? middleEllipsis(position.id);
}

function rateOf(
  { interest }: EarnPosition,
  status: StakePositionState,
  format: StakePositionFormatter,
): StakePositionRate | undefined {
  if (interest === undefined || !APY_ROW_STATES.has(status)) return undefined;
  if (interest.value === 0 && !SHOWS_ZERO_RATE) return undefined;
  return { value: format.percent(interest.value), type: interest.type };
}

export function toStakePositionDetailsProps(
  { position, status, isStale, isPolling }: ReadyStakePositionData,
  chainExit: StakePositionChainExit,
  format: StakePositionFormatter,
): StakePositionDetailsData {
  const { totalRewards, balance, deposited } = position;
  const initialDeposit =
    SHOWS_INITIAL_DEPOSIT && deposited !== undefined ? format.amount(deposited) : undefined;
  const isExitActionPending = chainExit.isPending || (EXIT_WAITS_FOR_POLLING && isPolling);
  const isOutOfDate =
    (STALE_SHOWS_UPDATING && isStale) || !isStatusConsistent(position.status, chainExit.state);

  return {
    status,
    totalRewards: totalRewards === undefined ? undefined : format.amount(totalRewards),
    rewardsHeadline: totalRewards === undefined ? undefined : format.rewardsHeadline(totalRewards),
    currentBalance: balance === undefined ? undefined : format.amount(balance),
    initialDepositCrypto: initialDeposit?.crypto,
    initialDepositFiat: initialDeposit?.fiat,
    apy: rateOf(position, status, format),
    validator: validatorOf(position),
    exitAction: chainExit.action,
    isExitActionPending,
    notice: selectNotice({ isPolling, chainNotice: chainExit.notice, isOutOfDate }),
    showEarnMore: EARN_MORE_STATES.has(chainExit.state),
    // As the exit: not while the backend has yet to show the user's own transaction.
    showReactivate: REACTIVATE_STATES.has(chainExit.state) && !isExitActionPending,
  };
}
