import type { StakePositionTrackedStep } from "../analytics/stakePositionEvents";
import type { StakePositionStep } from "../state/stakePositionStepReducer";
import type {
  ReadyStakePositionData,
  StakePositionData,
  StakePositionExitAction,
  StakePositionHeading,
  StakePositionSnapshot,
} from "../types";
import { getStakePositionValidatorName } from "./stakePositionDetails";

export type StakePositionTransactionStage = "confirm" | "signing" | "broadcasting";

/**
 * What a stake position surface shows. `TExit` is the exit as the app builds and signs it, and
 * `TDetails` what only one app adds to its details.
 */
export type StakePositionContent<
  TExit extends StakePositionExit,
  TDetails extends object = Record<never, never>,
> =
  | Readonly<{ view: "loading" | "notFound" }>
  | Readonly<{ view: "error"; retry: () => void }>
  | (Readonly<{
      view: "details";
      data: ReadyStakePositionData;
      snapshot: StakePositionSnapshot;
    }> &
      TDetails)
  | Readonly<{
      view: "transaction";
      exit: TExit;
      action: StakePositionExitAction;
      stage: StakePositionTransactionStage;
    }>
  | Readonly<{ view: "success"; action: StakePositionExitAction }>
  | Readonly<{
      view: "failure";
      action: StakePositionExitAction;
      error: Error;
      isSigned: boolean;
    }>;

export type StakePositionExit = Readonly<{ transactionKey: string }>;

export type StakePositionContentInputs<
  TExit extends StakePositionExit,
  TDetails extends object = Record<never, never>,
> = Readonly<{
  data: StakePositionData;
  /** The position as the chain holds it, if the account still does. */
  snapshot: StakePositionSnapshot | undefined;
  isSyncing: boolean;
  isClosed: boolean;
  /** What a position the backend cannot show to the wallet becomes while the surface is open. */
  whenUnavailable: "loading" | "notFound";
  /** What the app adds to the details. */
  detailsExtra: TDetails;
  /**
   * The exit the confirmation shows, given the validator name of the position, or `null` when the
   * account holds no position to exit.
   */
  confirmableExit: ((validatorName: string) => TExit) | null;
  /** The exit the user confirmed. */
  exitToSign: TExit | null;
}>;

const LOADING = { view: "loading" } as const;
const NOT_FOUND = { view: "notFound" } as const;
const DETAILS_HEADING: StakePositionHeading = { kind: "details" };

type ChangingAccount = Readonly<{
  balance: { toString(): string };
  spendableBalance: { toString(): string };
}>;

/** Changes whenever the exit transaction would: the confirmation then prepares it again. */
export function stakePositionRevisionOf(
  account: ChangingAccount,
  snapshot: StakePositionSnapshot | undefined,
): string {
  if (!snapshot) return "";
  const { state, amount, withdrawableAmount, canStake, canWithdraw } = snapshot;
  return [
    state,
    amount,
    withdrawableAmount,
    canStake,
    canWithdraw,
    account.balance,
    account.spendableBalance,
  ].join(":");
}

/**
 * The position as the details show it: the backend reports it, the chain decides its exit. A
 * position the chain no longer holds once synced is not found, whatever the backend still says.
 */
function positionContentOf<TExit extends StakePositionExit, TDetails extends object>({
  data,
  snapshot,
  isSyncing,
  whenUnavailable,
  detailsExtra,
}: StakePositionContentInputs<TExit, TDetails>): StakePositionContent<TExit, TDetails> {
  switch (data.kind) {
    case "loading":
      return LOADING;
    case "unavailable":
      return whenUnavailable === "loading" ? LOADING : NOT_FOUND;
    case "notFound":
      return NOT_FOUND;
    case "error":
      return { view: "error", retry: data.retry };
    case "ready":
      if (snapshot) return { view: "details", data, snapshot, ...detailsExtra };
      return isSyncing ? LOADING : NOT_FOUND;
  }
}

/** The content of the step, from the backend position and the account, shared by both apps. */
export function stakePositionContentOf<
  TExit extends StakePositionExit,
  TDetails extends object = Record<never, never>,
>(
  step: StakePositionStep,
  inputs: StakePositionContentInputs<TExit, TDetails>,
): StakePositionContent<TExit, TDetails> {
  const { isClosed, confirmableExit, exitToSign } = inputs;
  switch (step.name) {
    case "details":
      return positionContentOf(inputs);
    case "confirm": {
      const details = positionContentOf(inputs);
      // While the backend is awaited for a transaction that may have landed, the details keep the
      // exit disabled: a retry must not reach another signature around that gate.
      if (details.view !== "details" || !confirmableExit || details.data.isPolling) return details;
      const exit = confirmableExit(getStakePositionValidatorName(details.data.position));
      return { view: "transaction", exit, action: step.action, stage: "confirm" };
    }
    case "signing":
      // The surface stays mounted while it animates out: a signature must not start from there.
      if (isClosed || !exitToSign) return LOADING;
      return { view: "transaction", exit: exitToSign, action: step.action, stage: "signing" };
    case "broadcasting":
      if (!exitToSign) return LOADING;
      return { view: "transaction", exit: exitToSign, action: step.action, stage: "broadcasting" };
    case "success":
      return { view: "success", action: step.action };
    case "failure":
      return { view: "failure", action: step.action, error: step.error, isSigned: step.signed };
  }
}

/** The page the content shows to analytics, if it is one. */
export function stakePositionTrackedStepOf(
  content: StakePositionContent<StakePositionExit, object>,
): StakePositionTrackedStep | null {
  switch (content.view) {
    case "notFound":
      return { page: "unavailable", reason: "not_found" };
    case "error":
      return { page: "unavailable", reason: "load_error" };
    case "details":
      return { page: "details", positionStatus: content.data.status };
    case "transaction":
      return content.stage === "confirm" ? { page: "confirm", action: content.action } : null;
    case "success":
    case "failure":
      return { page: content.view, action: content.action };
    case "loading":
      return null;
  }
}

export const stakePositionPageKeyOf = (step: StakePositionTrackedStep | null) =>
  step && ("action" in step ? `${step.page}:${step.action}` : step.page);

export function stakePositionHeadingOf(
  content: StakePositionContent<StakePositionExit, object>,
): StakePositionHeading {
  switch (content.view) {
    case "transaction":
      return { kind: "confirm", action: content.action };
    case "success":
    case "failure":
      return { kind: "result", outcome: content.view };
    default:
      return DETAILS_HEADING;
  }
}
