import BigNumber from "bignumber.js";
import invariant from "invariant";
import React, { useState, useCallback, useEffect } from "react";
import { compose } from "redux";
import { connect } from "react-redux";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { Trans, withTranslation } from "react-i18next";
import { createStructuredSelector } from "reselect";
import { SyncSkipUnderPriority } from "@ledgerhq/live-common/bridge/react/index";
import { useClaimRejectionSync } from "@ledgerhq/live-common/families/cardano/react";
import { Track } from "@shared/analytics-react";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { COPY } from "./copy";
import { FlowKind, StepProps, St, StepId, UndelegateVariant } from "./types";
import { Account, AccountLike, Operation } from "@ledgerhq/types-live";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { accountSelector } from "~/renderer/reducers/accounts";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { closeModal, openModal } from "~/renderer/actions/modals";
import logger from "~/renderer/logger";
import Stepper from "~/renderer/components/Stepper";
import StepSummary, { StepSummaryFooter } from "./steps/StepSummary";
import StepPrepareSummary from "./steps/StepPrepareSummary";
import StepClaimSummary from "./steps/StepClaimSummary";
import GenericStepConnectDevice from "~/renderer/modals/Send/steps/GenericStepConnectDevice";
import StepConfirmation, { StepConfirmationFooter } from "./steps/StepConfirmation";
import {
  CardanoAccount,
  Transaction as CardanoTransaction,
} from "@ledgerhq/live-common/families/cardano/types";
import {
  canPrepareUndelegation,
  getUndelegationPreparation,
  getVoteDelegationEffect,
  isTransactionRejected,
  type UndelegationPreparation,
} from "@ledgerhq/live-common/families/cardano/drep";
import { TFunction } from "i18next";
import { Device } from "@ledgerhq/types-devices";

type OwnProps = {
  stepId: StepId;
  onClose: () => void;
  onChangeStepId: (a: StepId) => void;
  params: {
    account: CardanoAccount;
    kind?: FlowKind;
  };
  name: string;
};
type FlowProps = Omit<OwnProps, "params"> & {
  liveAccount: CardanoAccount;
  variant: UndelegateVariant;
  kind: FlowKind;
  preparation: UndelegationPreparation;
  onPrepareUndelegation: (() => void) | undefined;
};
type StateProps = {
  t: TFunction;
  device: Device | undefined | null;
  accounts: Account[];
  closeModal: (a: string) => void;
  openModal: (a: string) => void;
};
type Props = FlowProps & StateProps;

const makeSteps = (summary: St["component"]): Array<St> => [
  {
    id: "summary",
    label: <Trans i18nKey="cardano.unDelegation.flow.steps.summary.title" />,
    component: summary,
    noScroll: true,
    footer: StepSummaryFooter,
  },
  {
    id: "connectDevice",
    label: <Trans i18nKey="cardano.unDelegation.flow.steps.connectDevice.title" />,
    component: GenericStepConnectDevice,
    onBack: ({ transitionTo }: StepProps) => transitionTo("summary"),
  },
  {
    id: "confirmation",
    label: <Trans i18nKey="cardano.unDelegation.flow.steps.confirmation.title" />,
    component: StepConfirmation,
    footer: StepConfirmationFooter,
  },
];

const FLOWS = {
  prepare: {
    steps: makeSteps(StepPrepareSummary),
    transaction: { mode: "voteDelegate", voteTarget: { type: "abstain" } },
  },
  undelegate: {
    steps: makeSteps(StepSummary),
    transaction: { mode: "undelegate" },
  },
  claimReward: {
    steps: makeSteps(StepClaimSummary),
    transaction: { mode: "claimReward" },
  },
} as const;

const getFlow = (variant: UndelegateVariant, kind: FlowKind) => {
  if (variant === "prepare") return FLOWS.prepare;
  return kind === "claimRewards" ? FLOWS.claimReward : FLOWS.undelegate;
};

const canSign = (variant: UndelegateVariant, preparation: UndelegationPreparation): boolean =>
  variant === "execute" ? preparation === "notNeeded" : canPrepareUndelegation(preparation);

const getRewards = (account: AccountLike): BigNumber =>
  (account as CardanoAccount).cardanoResources.delegation?.rewards ?? new BigNumber(0);

const getPoolId = (account: AccountLike): string | undefined =>
  (account as CardanoAccount).cardanoResources.delegation?.poolId;

const needsNewReview = (
  kind: FlowKind,
  reviewed: AccountLike | undefined | null,
  current: CardanoAccount,
): boolean => {
  const isClaim = kind === "claimRewards";
  // An effective vote delegation needs no preparation, so it does not report pending operations.
  if (isClaim && current.pendingOperations.length > 0) return true;
  if (!reviewed) return false;
  // The withdrawal must match the rewards exactly.
  if (!getRewards(reviewed).eq(getRewards(current))) return true;
  if (!isClaim) return getPoolId(reviewed) !== getPoolId(current);
  // The summary must show the warning about an unknown vote delegation before the user signs.
  return (
    getVoteDelegationEffect(current) === "unknown" &&
    getVoteDelegationEffect(reviewed as CardanoAccount) !== "unknown"
  );
};

const mapStateToProps = createStructuredSelector({
  device: getCurrentDevice,
});
const mapDispatchToProps = {
  closeModal,
  openModal,
};

const FlowBody = ({
  t,
  stepId,
  device,
  closeModal,
  openModal,
  onChangeStepId,
  liveAccount,
  variant,
  kind,
  preparation,
  onPrepareUndelegation,
  name,
}: Props) => {
  const flow = getFlow(variant, kind);
  const { titleKey, prepareKey } = COPY[kind];
  const [optimisticOperation, setOptimisticOperation] = useState<Operation | null>(null);
  const [transactionError, setTransactionError] = useState<Error | null>(null);
  const [signed, setSigned] = useState(false);
  const dispatch = useDispatch();
  const bridge = useAccountBridge<CardanoTransaction>(liveAccount, undefined);
  const {
    transaction,
    setTransaction,
    updateTransaction,
    account,
    updateAccount,
    status,
    bridgeError,
    bridgePending,
  } = useBridgeTransaction(bridge, () => {
    invariant(liveAccount.cardanoResources, "cardano: account and cardano resources required");
    const transaction = bridge.createTransaction(liveAccount);
    return {
      account: liveAccount,
      transaction: bridge.updateTransaction(transaction, flow.transaction),
    };
  });

  useEffect(() => {
    if (stepId !== "summary" || account === liveAccount) return;
    updateAccount(liveAccount);
    updateTransaction(transaction => ({ ...transaction, protocolParams: undefined }));
  }, [stepId, account, liveAccount, updateAccount, updateTransaction]);

  const isClaim = variant === "execute" && kind === "claimRewards";
  const isOutdated =
    stepId === "connectDevice" &&
    !signed &&
    (!canSign(variant, preparation) ||
      (variant === "execute" && needsNewReview(kind, account, liveAccount)));
  const shownStepId = isOutdated ? "summary" : stepId;
  const isWaitingForSync =
    shownStepId === "summary" &&
    (liveAccount.pendingOperations.length > 0 || preparation === "voteNotSynced");
  useEffect(() => {
    if (isOutdated) onChangeStepId("summary");
  }, [isOutdated, onChangeStepId]);

  const handleCloseModal = useCallback(() => {
    closeModal(name);
  }, [closeModal, name]);
  const handleStepChange = useCallback((e: St) => onChangeStepId(e.id), [onChangeStepId]);
  const rejectedClaim =
    isClaim && signed && transactionError && isTransactionRejected(transactionError)
      ? transactionError
      : undefined;
  const claimSync = useClaimRejectionSync({
    accountId: liveAccount.id,
    lastSyncDate: liveAccount.lastSyncDate,
    rejection: rejectedClaim,
  });
  const handleRetry = useCallback(() => {
    if (rejectedClaim) {
      updateAccount(liveAccount);
      updateTransaction(transaction => ({ ...transaction, protocolParams: undefined }));
    }
    setTransactionError(null);
    setSigned(false);
    onChangeStepId("summary");
  }, [rejectedClaim, liveAccount, updateAccount, updateTransaction, onChangeStepId]);
  const handleTransactionError = useCallback((error: Error) => {
    if (error?.name !== "UserRefusedOnDevice") {
      logger.critical(error);
    }
    setTransactionError(error);
  }, []);
  const handleOperationBroadcasted = useCallback(
    (optimisticOperation: Operation) => {
      if (!account) return;
      dispatch(
        updateAccountWithUpdater(account.id, account =>
          addPendingOperation(account, optimisticOperation),
        ),
      );
      setOptimisticOperation(optimisticOperation);
      setTransactionError(null);
    },
    [account, dispatch],
  );
  const error = transactionError || bridgeError;
  const errorSteps = [];
  if (transactionError) {
    errorSteps.push(2);
  } else if (bridgeError) {
    errorSteps.push(0);
  }
  const stepperProps = {
    title: t(variant === "prepare" ? `${prepareKey}.title` : titleKey),
    device,
    account,
    transaction,
    signed,
    stepId: shownStepId,
    steps: flow.steps,
    errorSteps,
    disabledSteps: [],
    hideBreadcrumb: !!error && ["summary"].includes(shownStepId),
    onRetry: handleRetry,
    onStepChange: handleStepChange,
    onClose: handleCloseModal,
    error,
    status,
    optimisticOperation,
    openModal,
    setSigned,
    onChangeTransaction: setTransaction,
    onUpdateTransaction: updateTransaction,
    onOperationBroadcasted: handleOperationBroadcasted,
    onTransactionError: handleTransactionError,
    t,
    bridgePending,
    variant,
    kind,
    preparation,
    onPrepareUndelegation,
    claimSync: rejectedClaim ? claimSync : undefined,
  };
  return (
    <Stepper {...stepperProps}>
      {isWaitingForSync ? null : <SyncSkipUnderPriority priority={100} />}
    </Stepper>
  );
};

const C = compose(
  connect(mapStateToProps, mapDispatchToProps),
  withTranslation(),
)(FlowBody) as React.ComponentType<FlowProps>;

const Body = ({ params, stepId, onChangeStepId, ...props }: OwnProps) => {
  const { account, kind = "undelegate" } = params;
  const storedAccount = useSelector(state => accountSelector(state, { accountId: account.id }));
  const liveAccount = (storedAccount as CardanoAccount | undefined) ?? account;

  const [replaceUnknownVote, setReplaceUnknownVote] = useState(false);
  const preparation = getUndelegationPreparation(liveAccount, { replaceUnknownVote });
  const requiredVariant = preparation === "notNeeded" ? "execute" : "prepare";
  const [variant, setVariant] = useState<UndelegateVariant>(requiredVariant);
  if (stepId === "summary" && variant !== requiredVariant) setVariant(requiredVariant);

  const canReplaceUnknownVote =
    variant === "execute" &&
    preparation === "notNeeded" &&
    getUndelegationPreparation(liveAccount, { replaceUnknownVote: true }) !== "notNeeded";
  const handlePrepareUndelegation = useCallback(() => {
    setReplaceUnknownVote(true);
    onChangeStepId("summary");
  }, [onChangeStepId]);

  return (
    <>
      <C
        {...props}
        key={variant}
        stepId={stepId}
        onChangeStepId={onChangeStepId}
        liveAccount={liveAccount}
        variant={variant}
        kind={kind}
        preparation={preparation}
        onPrepareUndelegation={canReplaceUnknownVote ? handlePrepareUndelegation : undefined}
      />
      <Track
        onUnmount
        event={kind === "claimRewards" ? "CloseModalClaimRewards" : "CloseModalDelegation"}
      />
    </>
  );
};

export default Body;
