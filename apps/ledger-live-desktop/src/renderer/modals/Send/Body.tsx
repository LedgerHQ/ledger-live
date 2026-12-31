import React, { useCallback, useEffect, useMemo, useState } from "react";
import BigNumber from "bignumber.js";
import { connect } from "react-redux";
import { compose } from "redux";
import invariant from "invariant";
import { TFunction } from "i18next";
import { Trans, withTranslation } from "react-i18next";
import { createStructuredSelector } from "reselect";
import {
  addPendingOperation,
  getMainAccount,
  getRecentAddressesStore,
} from "@ledgerhq/live-common/account/index";
import { getAccountCurrency } from "@ledgerhq/live-common/account/helpers";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import {
  Account,
  AccountLike,
  Operation,
  TransactionCommon,
  AccountId,
} from "@ledgerhq/types-live";
import { Transaction } from "@ledgerhq/live-common/generated/types";
import logger from "~/renderer/logger";
import Stepper from "~/renderer/components/Stepper";
import { SyncSkipUnderPriority } from "@ledgerhq/live-common/bridge/react/index";
import { closeModal, openModal } from "~/renderer/actions/modals";
import { useSelector } from "LLD/hooks/redux";
import { accountsSelector, flattenAccountsSelector } from "~/renderer/reducers/accounts";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { Track } from "@shared/analytics-react";
import type { ModalData } from "~/renderer/modals/types";
import { useLLDCoinFamily } from "~/renderer/families";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import StepRecipient, { StepRecipientFooter } from "./steps/StepRecipient";
import StepAmount, { StepAmountFooter } from "./steps/StepAmount";
import StepConnectDevice from "./steps/StepConnectDevice";
import StepSummary, { StepSummaryFooter } from "./steps/StepSummary";
import StepConfirmation, { StepConfirmationFooter } from "./steps/StepConfirmation";
import StepWarning, { StepWarningFooter } from "./steps/StepWarning";
import type { St, StepId } from "./types";

export type Data = {
  account?: AccountLike | undefined | null;
  parentAccount?: Account | undefined | null;
  startWithWarning?: boolean;
  recipient?: string;
  skipRecipientStep?: boolean;
  amount?: BigNumber;
  disableBacks?: string[];
  walletConnectProxy?: boolean;
  transaction?: Transaction;
  // Called with the broadcast operation, which the handler then owns: supplying one makes the
  // flow skip onOperationBroadcasted, so nothing else will file it (GenericStepConnectDevice).
  onConfirmationHandler?: (operation: Operation) => void;
  onFailHandler?: () => void;
  stepId?: StepId;
};

type OwnProps = {
  title?: string;
  modalName?: keyof ModalData;
  stepId: StepId;
  onChangeStepId: (a: StepId) => void;
  onClose?: () => void | undefined;
  params: Data;
};
type StateProps = {
  t: TFunction;
  device: Device | undefined | null;
  accounts: Account[];
  closeModal: (a: string) => void;
  openModal: (b: string, a: unknown) => void;
  updateAccountWithUpdater: (b: AccountId, a: (a: Account) => Account) => void;
};
type Props = {} & OwnProps & StateProps;

const defaultCreateSteps = (disableBacks: string[] = []): St[] => {
  const steps: Array<St | undefined> = [
    {
      id: "warning",
      excludeFromBreadcrumb: true,
      component: StepWarning,
      footer: StepWarningFooter,
    },
    {
      id: "recipient",
      label: <Trans i18nKey="send.steps.recipient.title" />,
      component: StepRecipient,
      footer: StepRecipientFooter,
    },
    {
      id: "amount",
      label: <Trans i18nKey="send.steps.amount.title" />,
      component: StepAmount,
      footer: StepAmountFooter,
      onBack: !disableBacks.includes("amount")
        ? ({ transitionTo }) => transitionTo("recipient")
        : null,
    },
    {
      id: "summary",
      label: <Trans i18nKey="send.steps.summary.title" />,
      component: StepSummary,
      footer: StepSummaryFooter,
      onBack: !disableBacks.includes("transaction")
        ? ({ transitionTo }) => transitionTo("amount")
        : null,
    },
    {
      id: "device",
      label: <Trans i18nKey="send.steps.device.title" />,
      component: StepConnectDevice,
      onBack: !disableBacks.includes("device")
        ? ({ transitionTo }) => transitionTo("summary")
        : null,
    },
    {
      id: "confirmation",
      label: <Trans i18nKey="send.steps.confirmation.title" />,
      excludeFromBreadcrumb: true,
      component: StepConfirmation,
      footer: StepConfirmationFooter,
      onBack: null,
    },
  ];

  return steps.filter(Boolean) as St[];
};
const mapStateToProps = createStructuredSelector({
  device: getCurrentDevice,
  accounts: accountsSelector,
});

// Render an optional family-provided Send modal title component; fall back to the default title.
const SendModalTitle = ({
  Component,
  account,
  transaction,
  fallback,
}: {
  Component?: React.ComponentType<{
    account: Account;
    transaction: TransactionCommon | undefined | null;
    fallback: React.ReactNode;
  }>;
  account: Account | null;
  transaction: Transaction | undefined | null;
  fallback: React.ReactNode;
}) => {
  if (!Component || !account) return <>{fallback}</>;
  return <Component account={account} transaction={transaction} fallback={fallback} />;
};
const mapDispatchToProps = {
  closeModal,
  openModal,
  updateAccountWithUpdater,
};
const Body = ({
  t,
  device,
  openModal,
  closeModal,
  onChangeStepId,
  onClose,
  title,
  modalName = "MODAL_SEND",
  stepId,
  params,
  accounts,
  updateAccountWithUpdater,
}: Props) => {
  const openedFromAccount = !!params.account;

  const walletConnectProxy = !!params.walletConnectProxy;

  // initial values might coming from deeplink
  const [maybeAmount, setMaybeAmount] = useState(() => params.amount || null);
  const [maybeRecipient, setMaybeRecipient] = useState(() => params.recipient || null);
  const onResetMaybeAmount = useCallback(() => {
    setMaybeAmount(null);
  }, [setMaybeAmount]);
  const onResetMaybeRecipient = useCallback(() => {
    setMaybeRecipient(null);
  }, [setMaybeRecipient]);

  const initBridge = useAccountBridge(params?.account || accounts[0], params?.parentAccount);
  const {
    transaction,
    setTransaction,
    updateTransaction,
    account,
    parentAccount,
    setAccount,
    updateAccount,
    status,
    bridgeError,
    bridgePending,
  } = useBridgeTransaction(initBridge, () => {
    const parentAccount = params?.parentAccount;
    const account = params?.account || accounts[0];
    return {
      account,
      parentAccount,
      transaction: params.transaction,
    };
  });

  invariant(account, "account required");

  const bridge = useAccountBridge<Transaction>(account, parentAccount);

  // make sure step id is in sync
  useEffect(() => {
    const stepId = params?.startWithWarning ? "warning" : null;
    if (stepId) onChangeStepId(stepId);
  }, [onChangeStepId, params]);

  // Keep the modal's account fresh as the store updates in the background
  // (e.g. a coin-specific side-sync completing). `updateAccount` is guarded on
  // id equality, so this can never switch the modal to a different account,
  // it only ever refreshes data on the one already open. The in-progress
  // transaction (recipient, amount, memo) is untouched by this.
  const liveAccounts = useSelector(flattenAccountsSelector);
  useEffect(() => {
    if (!account) return;
    const liveAccount = liveAccounts.find(a => a.id === account.id);
    if (liveAccount && liveAccount !== account) {
      updateAccount(liveAccount);
    }
  }, [liveAccounts, account, updateAccount]);

  // Apply pre-filled recipient and amount to transaction when skipping steps
  useEffect(() => {
    if (!transaction) return;

    let updatedTransaction = transaction;
    let hasChanges = false;

    if (maybeRecipient && !transaction.recipient) {
      updatedTransaction = bridge.updateTransaction(updatedTransaction, {
        recipient: maybeRecipient,
      });
      hasChanges = true;
      onResetMaybeRecipient();
    }

    if (maybeAmount && !maybeAmount.eq(transaction.amount || new BigNumber(0))) {
      updatedTransaction = bridge.updateTransaction(updatedTransaction, { amount: maybeAmount });
      hasChanges = true;
      onResetMaybeAmount();
    }

    if (hasChanges) {
      setTransaction(updatedTransaction);
    }
  }, [
    bridge,
    maybeRecipient,
    maybeAmount,
    transaction,
    setTransaction,
    onResetMaybeRecipient,
    onResetMaybeAmount,
  ]);

  const [optimisticOperation, setOptimisticOperation] = useState<Operation | null>(null);
  const [transactionError, setTransactionError] = useState<Error | null>(null);
  const [signed, setSigned] = useState(false);
  const currency = account ? getAccountCurrency(account) : undefined;
  const currencyName = currency ? currency.name : undefined;
  const mainAccount = account ? getMainAccount(account, parentAccount) : null;
  const specific = useLLDCoinFamily(mainAccount?.currency.family);

  const [defaultSteps] = useState(() => defaultCreateSteps(params.disableBacks));
  const customSteps = useMemo(() => {
    return specific?.createSendSteps?.(params.disableBacks) ?? null;
  }, [specific, params.disableBacks]);

  // This assertion is necessary as a workaround for errors related to stepID. At the moment,
  // there are no plans to fully extend the send modal with custom steps
  const steps = (customSteps as St[] | null) ?? defaultSteps;

  const handleCloseModal = useCallback(() => {
    closeModal(modalName);
  }, [modalName, closeModal]);
  const handleChangeAccount = useCallback(
    (nextAccount: AccountLike, nextParentAccount?: Account | null) => {
      if (account !== nextAccount) {
        setAccount(nextAccount, nextParentAccount);
      }
    },
    [account, setAccount],
  );

  const handleRetry = useCallback(() => {
    setTransactionError(null);
    setOptimisticOperation(null);
    setSigned(false);
  }, []);
  const handleTransactionError = useCallback((error: Error) => {
    if (error?.name !== "UserRefusedOnDevice") {
      logger.critical(error);
    }
    setTransactionError(error);
  }, []);
  const handleOperationBroadcasted = useCallback(
    (optimisticOperation: Operation) => {
      if (!account) return;
      const mainAccount = getMainAccount(account, parentAccount);
      updateAccountWithUpdater(mainAccount.id, account =>
        addPendingOperation(account, optimisticOperation),
      );
      setOptimisticOperation(optimisticOperation);
      setTransactionError(null);
      if (transaction && mainAccount) {
        const store = getRecentAddressesStore();
        const ensName = transaction.recipientDomain?.domain;
        store.addAddress(mainAccount.currency.id, transaction.recipient, ensName);
      }
    },
    [account, parentAccount, updateAccountWithUpdater, transaction],
  );
  const handleStepChange = useCallback(
    (e: { id: StepId }) => onChangeStepId(e.id),
    [onChangeStepId],
  );
  const errorSteps = [];
  if (transactionError) {
    errorSteps.push(3);
  } else if (bridgeError) {
    errorSteps.push(0);
  }
  const error = transactionError || bridgeError;
  const stepperProps = {
    modalName,
    stepId,
    steps,
    errorSteps,
    device,
    openedFromAccount,
    account,
    parentAccount,
    transaction,
    signed,
    currencyName,
    hideBreadcrumb: (!!error && ["recipient", "amount"].includes(stepId)) || stepId === "warning",
    error,
    status,
    bridgePending,
    optimisticOperation,
    openModal,
    onClose,
    setSigned,
    closeModal: handleCloseModal,
    onChangeAccount: handleChangeAccount,
    onChangeTransaction: setTransaction,
    onRetry: handleRetry,
    onStepChange: handleStepChange,
    onOperationBroadcasted: handleOperationBroadcasted,
    onTransactionError: handleTransactionError,
    maybeAmount,
    onResetMaybeAmount,
    maybeRecipient,
    onResetMaybeRecipient,
    updateTransaction,
    updateAccount,
    walletConnectProxy,
    onConfirmationHandler: params.onConfirmationHandler,
    onFailHandler: params.onFailHandler,
  };

  if (!status) {
    return null;
  }

  return (
    <Stepper
      {...stepperProps}
      title={
        stepId === "warning" ? (
          t("common.information")
        ) : (
          <SendModalTitle
            Component={specific?.SendModalTitle}
            account={mainAccount}
            transaction={transaction}
            fallback={title ?? t("send.title")}
          />
        )
      }
    >
      {stepId === "confirmation" ? null : <SyncSkipUnderPriority priority={100} />}
      <Track onUnmount event="CloseModalSend" />
      {specific?.PostBroadcastEffect && optimisticOperation && mainAccount && transaction ? (
        <specific.PostBroadcastEffect
          account={mainAccount}
          transaction={transaction}
          operation={optimisticOperation}
        />
      ) : null}
    </Stepper>
  );
};

const m = compose(
  connect(mapStateToProps, mapDispatchToProps),
  withTranslation(),
)(Body) as React.ComponentType<OwnProps>;
export default m;
