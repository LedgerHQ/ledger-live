import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { findSolanaStakingPosition } from "@ledgerhq/live-common/families/solana/logic";
import { useSolanaStakesWithMeta } from "@ledgerhq/live-common/families/solana/react";
import type {
  SolanaAccount,
  SolanaStakingPosition,
} from "@ledgerhq/live-common/families/solana/types";
import { getApyAppearance } from "@ledgerhq/live-common/modularDrawer/utils/getApyAppearance";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Operation } from "@ledgerhq/types-live";
import {
  answerStakePositionUnavailable,
  consumeStakePositionIntent,
  dismissStakePosition,
  getExitAction,
  getExitAmount,
  releaseStakePosition,
  reopenStakePosition,
  stakePositionContentOf,
  stakePositionHeadingOf,
  stakePositionRevisionOf,
  stakePositionTrackedStepOf,
  startSigningStakePosition,
  toChainExit,
  toStakePositionDetailsProps,
  useStakePositionData,
  useStakePositionIntent,
  useStakePositionSteps,
  useStakePositionTracking,
  useTrackStepOnEntry,
  type StakePositionApyAppearance,
  type StakePositionConfirmProps,
  type StakePositionContent,
  type StakePositionData,
  type StakePositionDetailsProps,
  type StakePositionExitAction,
  type StakePositionFormatter,
  type StakePositionResultProps,
  type StakePositionSnapshot,
  type StakePositionStep,
  type StakePositionSurfaceProps,
  type StakePositionTrackedButton,
} from "@features/flow-stake-position";
import type { StakePositionSheetProps } from "LLM/features/StakePosition";
import type { RootStackParamList } from "~/components/RootNavigator/types/RootNavigator";
import { NavigatorName, ScreenName } from "~/const";
import { getCountryLocale } from "~/helpers/getStakeLabelLocaleBased";
import { useMaybeAccountName } from "~/reducers/wallet";
import { canActivateStake } from "./canActivateStake";
import type { ExitTransactionProps, PreparedExit } from "./ExitTransaction";
import { toStakePositionSnapshot } from "./solanaStakePosition";
import { useExitReconciliation } from "./useExitReconciliation";
import { useStakePositionFormatter } from "./useStakePositionFormatter";

/** The exit as the user confirmed it: the device signs this one whatever the account becomes. */
type ExitToSign = Readonly<{
  transactionKey: string;
  account: SolanaAccount;
  position: SolanaStakingPosition;
  validatorName: string;
}>;

type SheetContent = StakePositionContent<ExitToSign>;

export type SolanaStakePositionSheetBody =
  | Readonly<{ kind: "loading" | "notFound"; onDismiss: () => void }>
  | Readonly<{ kind: "error"; onDismiss: () => void; onRetry: () => void }>
  | Readonly<{ kind: "details"; details: StakePositionDetailsProps; currency: CryptoCurrency }>
  | Readonly<{
      kind: "confirm";
      confirm: Omit<StakePositionConfirmProps, "errorContent">;
      error: Error | undefined;
    }>
  | Readonly<{ kind: "processing"; action: StakePositionExitAction }>
  | Readonly<{
      kind: "success";
      result: Extract<StakePositionResultProps, { outcome: "success" }>;
    }>
  | Readonly<{ kind: "failure"; error: Error; isSigned: boolean; onRetry: () => void }>;

export type SolanaStakePositionSheetViewModel = Readonly<{
  surface: Omit<StakePositionSurfaceProps, "children">;
  body: SolanaStakePositionSheetBody;
  /** The exit transaction and its device step, next to the sheet. */
  exitTransaction: ExitTransactionProps | null;
}>;

type BodyActions = Readonly<{
  ticker: string;
  accountName: string | undefined;
  currency: CryptoCurrency;
  format: StakePositionFormatter;
  apyAppearance: StakePositionApyAppearance;
  isSyncing: boolean;
  prepared: PreparedExit | null;
  dismiss: () => void;
  earnMore: () => void;
  reactivate?: () => void;
  selectExitAction: (action: StakePositionExitAction) => void;
  confirmExit: () => void;
  viewTransaction?: () => void;
  retry: () => void;
  retryLoad: () => void;
}>;

const LOADING: SheetContent = { view: "loading" };

/** The device sheet shows the exit and this one steps aside, until the signature is handed over. */
const isOnDeviceStep = (content: SheetContent) =>
  content.view === "transaction" && content.stage === "signing";

function detailsBodyOf(
  { data, snapshot }: Extract<SheetContent, { view: "details" }>,
  actions: BodyActions,
): SolanaStakePositionSheetBody {
  // The mobile design has no initial deposit row: its two web only props stay behind.
  const {
    initialDepositCrypto: _crypto,
    initialDepositFiat: _fiat,
    ...details
  } = toStakePositionDetailsProps(data, toChainExit(snapshot, false), actions.format);
  return {
    kind: "details",
    details: {
      ...details,
      apyAppearance: actions.apyAppearance,
      ticker: actions.ticker,
      accountName: actions.accountName,
      onEarnMore: actions.earnMore,
      onReactivate: actions.reactivate,
      onSelectExitAction: actions.selectExitAction,
      testID: "stake-position-details",
    },
    currency: actions.currency,
  };
}

function confirmBodyOf(
  { exit, action, stage }: Extract<SheetContent, { view: "transaction" }>,
  actions: BodyActions,
): SolanaStakePositionSheetBody {
  if (stage === "broadcasting") return { kind: "processing", action };
  const { prepared } = actions;
  const exitAmount = getExitAmount(toStakePositionSnapshot(exit.position), action);
  const preparedExit = prepared?.transactionKey === exit.transactionKey ? prepared : null;
  return {
    kind: "confirm",
    confirm: {
      action,
      ticker: actions.ticker,
      amount: actions.format.amount(exitAmount.toString()).crypto,
      validatorName: exit.validatorName,
      accountName: actions.accountName,
      // The sync may still change the position: the exit waits for it.
      isPending:
        !preparedExit || preparedExit.isPending || stage === "signing" || actions.isSyncing,
      isConfirmDisabled: !preparedExit?.isReady || preparedExit.error !== undefined,
      onConfirm: actions.confirmExit,
      testID: "stake-position-confirm",
    },
    error: preparedExit?.error,
  };
}

function bodyOf(content: SheetContent, actions: BodyActions): SolanaStakePositionSheetBody {
  switch (content.view) {
    case "loading":
    case "notFound":
      return { kind: content.view, onDismiss: actions.dismiss };
    case "error":
      return { kind: "error", onDismiss: actions.dismiss, onRetry: actions.retryLoad };
    case "details":
      return detailsBodyOf(content, actions);
    case "transaction":
      return confirmBodyOf(content, actions);
    case "success":
      return {
        kind: "success",
        result: {
          outcome: "success",
          action: content.action,
          ticker: actions.ticker,
          onViewTransaction: actions.viewTransaction,
          testID: "stake-position-success",
        },
      };
    case "failure":
      return {
        kind: "failure",
        error: content.error,
        isSigned: content.isSigned,
        onRetry: actions.retry,
      };
  }
}

type ShownContentInputs = Readonly<{
  step: StakePositionStep;
  data: StakePositionData;
  account: SolanaAccount;
  position: SolanaStakingPosition | undefined;
  snapshot: StakePositionSnapshot | undefined;
  attempt: number;
  isSyncing: boolean;
  isClosed: boolean;
  isAccountRemoved: boolean;
  isSigned: boolean;
  exitToSign: ExitToSign | null;
}>;

function shownContentOf({
  step,
  data,
  account,
  position,
  snapshot,
  attempt,
  isSyncing,
  isClosed,
  isAccountRemoved,
  isSigned,
  exitToSign,
}: ShownContentInputs): SheetContent {
  // A removed account is only the snapshot the request first saw: nothing in it can be shown.
  if (isAccountRemoved && !isSigned) return { view: "notFound" };

  return stakePositionContentOf(step, {
    data,
    snapshot,
    isSyncing,
    isClosed,
    whenUnavailable: "loading",
    detailsExtra: {},
    confirmableExit: position
      ? validatorName => ({
          transactionKey: `${attempt}:${stakePositionRevisionOf(account, snapshot)}`,
          account,
          position,
          validatorName,
        })
      : null,
    exitToSign,
  });
}

/**
 * One SOL stake position, from its details to its full deactivation or withdrawal signed on the
 * device. Every figure of the details comes from the Earn backend; the account state builds,
 * gates and signs the exit, found by the stake account of the request. The device step shows in
 * its own sheet, while this one steps aside. This one comes back once the signature is handed
 * over, to show the exit being processed, then its result.
 */
export function useSolanaStakePositionSheetViewModel({
  account: requestAccount,
  isAccountRemoved,
  request,
  phase,
  isSyncing: isAccountSyncing,
  onEarnMore,
}: StakePositionSheetProps): SolanaStakePositionSheetViewModel {
  const account = requestAccount as SolanaAccount;
  const { isReconciling, startReconciliation } = useExitReconciliation(account);
  // A failed broadcast may have landed: the account is awaited from then, queued or syncing.
  const isSyncing = isAccountSyncing || isReconciling;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  // The delegation flow is reached with the loose typing its other entry point uses: the screens
  // named Delegation Summary of the root stack do not share their params.
  const flowNavigation =
    useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const [step, dispatchStep] = useStakePositionSteps();
  const [exitToSign, setExitToSign] = useState<ExitToSign | null>(null);
  const [prepared, setPrepared] = useState<PreparedExit | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [operation, setOperation] = useState<Operation | null>(null);
  const format = useStakePositionFormatter(account);
  const apyAppearance = getApyAppearance(getCountryLocale());
  const ticker = account.currency.ticker;
  const accountName = useMaybeAccountName(account);
  const { trackStep, trackButton } = useStakePositionTracking({ origin: request.origin, ticker });
  const requestId = request.id;
  const isClosed = phase === "closed";
  const isSigned = phase === "committed" || phase === "settled";

  const data = useStakePositionData({
    request,
    isOpen: !isClosed,
    network: account.currency.id,
    ownerAddress: account.freshAddress,
  });
  const position = useMemo(
    () => (isAccountRemoved ? undefined : findSolanaStakingPosition(account, request.positionId)),
    [account, isAccountRemoved, request.positionId],
  );
  const snapshot = useMemo(() => position && toStakePositionSnapshot(position), [position]);
  const stakesWithMeta = useSolanaStakesWithMeta(account.currency, account.stakingResources);
  const exitAction = snapshot ? getExitAction(snapshot) : null;

  const shownContent = shownContentOf({
    step,
    data,
    account,
    position,
    snapshot,
    attempt,
    isSyncing,
    isClosed,
    isAccountRemoved,
    isSigned,
    exitToSign,
  });
  // The Earn live app shows its own menu for a position the host cannot show, instead of a sheet.
  const isUnavailableToEarn =
    request.origin === "earn" && !isAccountRemoved && shownContent.view === "notFound";
  const content = isUnavailableToEarn ? LOADING : shownContent;
  const trackedStep = isClosed ? null : stakePositionTrackedStepOf(content);
  const isFailure = content.view === "failure";
  const isUnsignedExitLost = phase === "signing" && content.view === "notFound";

  useEffect(() => {
    if (isUnavailableToEarn) answerStakePositionUnavailable(requestId);
  }, [isUnavailableToEarn, requestId]);

  // A result has no close button of its own: a signing or signed request opens again, so the
  // header closes it and a new request is no longer refused.
  useEffect(() => {
    if (isFailure || isUnsignedExitLost) reopenStakePosition(requestId);
  }, [isFailure, isUnsignedExitLost, requestId]);

  useEffect(() => {
    if (step.name === "confirm" && step.action !== exitAction) dispatchStep({ type: "back" });
  }, [dispatchStep, exitAction, step]);

  const consumeIntent = useCallback(() => consumeStakePositionIntent(requestId), [requestId]);
  // A sheet over a signed request, or one awaiting the backend, keeps its exit disabled: the
  // intent must neither open that confirmation nor be spent before it can.
  const isIntentSettled =
    phase === "open" && content.view === "details" && !isSyncing && !content.data.isPolling;
  useStakePositionIntent({
    intent: request.intent,
    onApplied: consumeIntent,
    isReady: isIntentSettled,
    isSettled: isIntentSettled,
    exitAction,
    step,
    dispatchStep,
  });

  useTrackStepOnEntry(trackedStep, trackStep);

  const trackPageButton = (button: StakePositionTrackedButton) => {
    if (!trackedStep) return;
    trackButton(button, trackedStep.page, "action" in trackedStep ? trackedStep.action : undefined);
  };

  const dismiss = () => {
    trackPageButton("close");
    dismissStakePosition(requestId);
  };

  const selectExitAction = (action: StakePositionExitAction) => {
    trackButton(action, "details", action);
    dispatchStep({ type: "selectExit", action });
  };

  const earnMore = () => {
    trackButton("earn_more", "details");
    onEarnMore();
  };

  const confirmExit = () => {
    // The sync may still change the position: the user confirms the exit of the synced one.
    if (content.view !== "transaction" || content.stage !== "confirm" || isSyncing) return;
    trackPageButton("confirm");
    startSigningStakePosition(requestId);
    setExitToSign(content.exit);
    dispatchStep({ type: "confirm" });
  };

  const markSigned = useCallback(() => dispatchStep({ type: "signed" }), [dispatchStep]);
  const markBroadcasted = useCallback(
    (broadcasted: Operation) => {
      setOperation(broadcasted);
      dispatchStep({ type: "broadcasted" });
    },
    [dispatchStep],
  );
  const markFailed = useCallback(
    (error: Error) => dispatchStep({ type: "failed", error }),
    [dispatchStep],
  );
  const cancelSignature = useCallback(() => dismissStakePosition(requestId), [requestId]);

  const retry = () => {
    trackPageButton("try_again");
    setExitToSign(null);
    setAttempt(current => current + 1);
    dispatchStep({ type: "retry" });
  };

  const retryLoad = () => {
    if (content.view !== "error") return;
    trackPageButton("retry_load");
    content.retry();
  };

  // A deactivated stake is delegated again by the Activate flow of the account screen, which the
  // request leaves to: the sheet closes without an action, as for any other close. As the exit,
  // it waits for the sync, which may show the stake already withdrawn, and only an open request
  // can leave.
  const stakeWithMeta = stakesWithMeta.find(({ stake }) => stake.positionId === request.positionId);
  const reactivate =
    phase === "open" &&
    !isSyncing &&
    !isAccountRemoved &&
    stakeWithMeta &&
    canActivateStake(stakeWithMeta.stake)
      ? () => {
          trackButton("reactivate", "details");
          dismissStakePosition(requestId);
          flowNavigation.navigate(NavigatorName.Base, {
            screen: NavigatorName.SolanaDelegationFlow,
            params: {
              screen: ScreenName.DelegationSummary,
              params: {
                accountId: account.id,
                delegationAction: { kind: "change", stakeAction: "activate", stakeWithMeta },
              },
            },
          });
        }
      : undefined;

  const viewTransaction =
    operation && !isAccountRemoved
      ? () => {
          trackPageButton("view_transaction");
          dismissStakePosition(requestId);
          navigation.navigate(NavigatorName.Base, {
            screen: ScreenName.OperationDetails,
            params: { accountId: account.id, operation },
          });
        }
      : undefined;

  const body = bodyOf(content, {
    ticker,
    accountName,
    currency: account.currency,
    format,
    apyAppearance,
    isSyncing,
    prepared,
    dismiss,
    earnMore,
    reactivate,
    selectExitAction,
    confirmExit,
    viewTransaction,
    retry,
    retryLoad,
  });

  // Mounted from the confirmation to the result, so the device step can animate out.
  const transactionExit =
    content.view === "transaction" && !isClosed
      ? { exit: content.exit, action: content.action, stage: content.stage }
      : null;
  const signedExit =
    exitToSign && step.name !== "details"
      ? { exit: exitToSign, action: step.action, stage: "ended" as const }
      : null;
  const shownExit = transactionExit ?? signedExit;

  return {
    surface: {
      isOpen: !isClosed && !isOnDeviceStep(content),
      heading: stakePositionHeadingOf(content),
      ticker,
      currencyName: account.currency.name,
      onDismiss: dismiss,
      onHidden: () => releaseStakePosition(requestId),
      isDismissible: phase !== "committed",
      testID: "stake-position-sheet",
    },
    body,
    exitTransaction: shownExit && {
      requestId,
      transactionKey: shownExit.exit.transactionKey,
      account: shownExit.exit.account,
      position: shownExit.exit.position,
      action: shownExit.action,
      stage: shownExit.stage,
      onPreparedChange: setPrepared,
      onCancel: cancelSignature,
      onSigned: markSigned,
      onBroadcasted: markBroadcasted,
      onFailed: markFailed,
      onBroadcastRejected: startReconciliation,
    },
  };
}
