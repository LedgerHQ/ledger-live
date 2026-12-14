import { useCallback, useEffect, useMemo, useState } from "react";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { useBridgeSync } from "@ledgerhq/live-common/bridge/react/index";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { requireStakePositionId } from "@ledgerhq/live-common/families/solana/logic";
import type {
  SolanaAccount,
  SolanaStakingPosition,
  Transaction,
} from "@ledgerhq/live-common/families/solana/types";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import type { Operation, ResolvedAccountBridge, SignedOperation } from "@ledgerhq/types-live";
import {
  commitStakePosition,
  releaseStakePosition,
  settleStakePosition,
  useMarkStakePositionTransacted,
  type StakePositionExitAction,
} from "@features/flow-stake-position";
import type { StakePositionSignatureProps } from "LLM/features/StakePosition/signature";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { useDispatch, useSelector, useStore } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";
import { broadcastLogger } from "~/datadog";
import logger from "~/logger";
import { mevProtectionSelector } from "~/reducers/settings";
import { exitTransactionPatch } from "../solanaStakePosition";

/** Where the exit stands: confirmed by the user, signed on the device, broadcast, then over. */
export type ExitTransactionStage = "confirm" | "signing" | "broadcasting" | "ended";

/** What the confirmation shows of the prepared transaction. */
export type PreparedExit = Readonly<{
  transactionKey: string;
  isPending: boolean;
  isReady: boolean;
  error: Error | undefined;
}>;

export type ExitTransactionProps = Readonly<{
  requestId: number;
  /** The exit it prepares: remount it with another key to prepare a newer one. */
  transactionKey: string;
  /** Read once, when it mounts. */
  account: SolanaAccount;
  position: SolanaStakingPosition;
  action: StakePositionExitAction;
  stage: ExitTransactionStage;
  onPreparedChange: (prepared: PreparedExit) => void;
  /** The user left the device step before the transaction was signed. */
  onCancel: () => void;
  onSigned: () => void;
  onBroadcasted: (operation: Operation) => void;
  onFailed: (error: Error) => void;
  /** The network refused the signed transaction, or did not confirm it: it may still have landed. */
  onBroadcastRejected: () => void;
}>;

function buildExitTransaction(
  bridge: ResolvedAccountBridge<Transaction>,
  account: SolanaAccount,
  position: SolanaStakingPosition,
  action: StakePositionExitAction,
): Transaction {
  return bridge.updateTransaction(
    bridge.createTransaction(account),
    exitTransactionPatch(position, action),
  );
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

/** The signing and broadcast steps skip the syncs under this priority: the reconciliation uses it. */
export const SYNC_SKIP_PRIORITY = 100;

/** The network may have taken the transaction, whose confirmation just did not come in time. */
const isConfirmationTimeout = ({ name }: Error) => name === "SolanaTxConfirmationTimeout";

/**
 * Prepares the exit transaction of the position, then signs it on the device and broadcasts it.
 * It lives next to the stake position sheet, not in it: that sheet closes while the device step
 * shows, and its content goes with it.
 */
export function useExitTransactionViewModel({
  requestId,
  transactionKey,
  account,
  position,
  action,
  stage,
  onPreparedChange,
  onCancel,
  onSigned,
  onBroadcasted,
  onFailed,
  onBroadcastRejected,
}: ExitTransactionProps) {
  const dispatch = useDispatch();
  const store = useStore();
  const mevProtected = useSelector(mevProtectionSelector);
  const markTransacted = useMarkStakePositionTransacted();
  const sync = useBridgeSync();
  const bridge = useAccountBridge<Transaction>(account);
  const { transaction, status, bridgeError, bridgePending } = useBridgeTransaction<Transaction>(
    bridge,
    () => ({
      account,
      parentAccount: undefined,
      transaction: buildExitTransaction(bridge, account, position, action),
    }),
  );
  const error: Error | undefined = bridgeError ?? Object.values(status.errors)[0];
  const isReady = Boolean(transaction) && !bridgePending;

  useEffect(() => {
    onPreparedChange({ transactionKey, isPending: bridgePending, isReady, error });
  }, [bridgePending, error, isReady, onPreparedChange, transactionKey]);

  const broadcastConfig = useMemo(
    () => ({
      mevProtected,
      source: {
        type: "coin-module" as const,
        name: "ledger-live-mobile",
        flags: { newSendFlow: false },
      },
    }),
    [mevProtected],
  );
  const broadcast = useBroadcast({
    account,
    parentAccount: undefined,
    transaction,
    broadcastConfig,
    logger: broadcastLogger,
  });

  const accountId = account.id;
  const ownerAddress = account.freshAddress;
  const positionId = requireStakePositionId(position);
  const handleBroadcasted = useCallback(
    (operation: Operation) => {
      dispatch(
        updateAccountWithUpdater({
          accountId,
          updater: current => addPendingOperation(current, operation),
        }),
      );
      markTransacted({ ownerAddress, positionId, action });
      settleStakePosition(requestId, action);
      onBroadcasted(operation);
    },
    [
      accountId,
      action,
      dispatch,
      markTransacted,
      onBroadcasted,
      ownerAddress,
      positionId,
      requestId,
    ],
  );

  const handleFailed = useCallback(
    (failure: Error) => {
      if (failure.name !== "UserRefusedOnDevice") logger.critical(failure);
      onFailed(failure);
    },
    [onFailed],
  );

  const handleSigned = useCallback(
    (signedOperation: SignedOperation) => {
      // The account may have left the wallet in the instant the signature arrives, before the
      // sheet has rendered it: read the store, not the props. The request opens again once the
      // sheet sees it, and nothing is sent.
      if (!accountsSelector(store.getState()).some(({ id }) => id === accountId)) return;
      // The request may have been dismissed while the signature was in flight: it then sends nothing.
      if (!commitStakePosition(requestId)) return;
      onSigned();
      broadcast(signedOperation).then(handleBroadcasted, (error_: unknown) => {
        const failure = toError(error_);
        // A rejected broadcast can still have landed. The account is synced, and the sheet waits
        // for it before it prepares another exit; a timeout is awaited on the backend as well, as
        // a transaction the position may still show. The skip of the broadcast step is still
        // mounted: this sync must pass it.
        sync({
          type: "SYNC_ONE_ACCOUNT",
          accountId,
          priority: SYNC_SKIP_PRIORITY,
          reason: "stake-position-exit-failed",
        });
        onBroadcastRejected();
        if (isConfirmationTimeout(failure)) markTransacted({ ownerAddress, positionId, action });
        handleFailed(failure);
      });
    },
    [
      accountId,
      action,
      broadcast,
      handleBroadcasted,
      handleFailed,
      markTransacted,
      onBroadcastRejected,
      onSigned,
      ownerAddress,
      positionId,
      requestId,
      store,
      sync,
    ],
  );

  // The device sheet closes once the signature is handed over, and stays mounted while it animates
  // out: the network takes the signed transaction without the device, which must not offer to
  // sign it again if it disconnects.
  const isSigning = stage === "signing";
  const [isSignatureShown, setIsSignatureShown] = useState(isSigning);
  if (isSigning && !isSignatureShown) setIsSignatureShown(true);
  const onSignatureDismissed = useCallback(() => {
    // A request closed while its position sheet was already hidden has no hide left to release it.
    releaseStakePosition(requestId);
    if (!isSigning) setIsSignatureShown(false);
  }, [isSigning, requestId]);

  const signature: StakePositionSignatureProps | null =
    isSignatureShown && transaction
      ? {
          account,
          transaction,
          status,
          action,
          isOpen: isSigning,
          onSigned: handleSigned,
          onFailed: handleFailed,
          onCancel,
          onDismissed: onSignatureDismissed,
        }
      : null;

  // Syncing waits until the exit is broadcast, whoever shows it.
  return { isSyncSkipped: isSigning || stage === "broadcasting", signature };
}
