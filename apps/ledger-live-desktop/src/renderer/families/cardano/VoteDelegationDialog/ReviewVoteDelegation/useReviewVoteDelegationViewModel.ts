import { useEffect, useRef, useState } from "react";
import type BigNumber from "bignumber.js";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import type {
  CardanoAccount,
  Transaction,
  TransactionStatus,
} from "@ledgerhq/live-common/families/cardano/types";
import { trackGovernanceButton } from "../../governanceAnalytics";
import { useVoteDelegationSignature } from "../Signature/useVoteDelegationSignature";
import type { PredefinedVoteTarget } from "../types";

type Params = Readonly<{
  account: CardanoAccount;
  voteTarget: PredefinedVoteTarget;
  onClose: () => void;
}>;

const getBlockingIssue = ({ errors, warnings }: TransactionStatus): Error | undefined =>
  Object.values(errors)[0] ?? warnings.voteTarget;

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const isSameAmount = (a: BigNumber | undefined, b: BigNumber | undefined) =>
  a && b ? a.eq(b) : a === b;

const hasSameCosts = (a: TransactionStatus, b: TransactionStatus) =>
  isSameAmount(a.estimatedFees, b.estimatedFees) && isSameAmount(a.deposit, b.deposit);

export function useReviewVoteDelegationViewModel({ account, voteTarget, onClose }: Params) {
  const bridge = useAccountBridge<Transaction>(account);
  const bridgeTransaction = useBridgeTransaction<Transaction>(bridge, () => ({
    account,
    parentAccount: undefined,
    transaction: bridge.updateTransaction(bridge.createTransaction(account), {
      mode: "voteDelegate",
      voteTarget,
    }),
  }));
  const { transaction, updateTransaction, updateAccount, bridgePending, bridgeError } =
    bridgeTransaction;
  // The generic hook types the status of every family.
  const status: TransactionStatus = bridgeTransaction.status;

  const signature = useVoteDelegationSignature({ account, voteTarget, onClose });
  const isReviewing = signature.phase === "review";
  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState<Error>();

  const liveAccountRef = useRef(account);
  useEffect(() => {
    liveAccountRef.current = account;
  }, [account]);

  // useBridgeTransaction keeps its first account, and an account update alone revalidates nothing.
  const reviewedAccountRef = useRef(account);
  useEffect(() => {
    if (!isReviewing || reviewedAccountRef.current === account) return;
    reviewedAccountRef.current = account;
    setCheckError(undefined);
    updateAccount(account);
    updateTransaction(current => ({ ...current }));
  }, [account, isReviewing, updateAccount, updateTransaction]);

  const blockingIssue = bridgeError ?? (bridgePending ? undefined : getBlockingIssue(status));

  const signIfStillValid = async (reviewed: Transaction) => {
    const prepared = await bridge.prepareTransaction(account, reviewed);
    const checked: TransactionStatus = await bridge.getTransactionStatus(account, prepared);
    const isUnchanged =
      liveAccountRef.current === account &&
      !getBlockingIssue(checked) &&
      hasSameCosts(checked, status);

    if (!isUnchanged) {
      setCheckError(getBlockingIssue(checked));
      updateTransaction(() => ({ ...prepared }));
      return;
    }
    await signature.start({ account, transaction: prepared, status: checked });
  };

  const onContinue = () => {
    if (!transaction) return;

    trackGovernanceButton("Vote delegation review", "Continue", voteTarget);
    setCheckError(undefined);
    setIsChecking(true);
    signIfStillValid(transaction)
      .catch(error => setCheckError(toError(error)))
      .finally(() => setIsChecking(false));
  };

  return {
    signature,
    issue: blockingIssue ?? checkError,
    status,
    isPending: bridgePending,
    isContinueLoading: (bridgePending && !bridgeError) || isChecking,
    isContinueDisabled: bridgePending || isChecking || Boolean(blockingIssue),
    onContinue,
  };
}
