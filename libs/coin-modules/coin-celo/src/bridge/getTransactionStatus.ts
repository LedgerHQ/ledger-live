import { electionABI, lockedGoldABI } from "@celo/abis";
import { isAddress } from "viem";
import {
  AmountRequired,
  FeeNotLoaded,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  NotEnoughBalanceFees,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import { findSubAccountById } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountBridge, TokenAccount } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { CeloCoinConfig, CeloContext } from "../config";
import { CeloAllFundsWarning, CeloEpochProcessingActive, CeloGroupNotVotable } from "../errors";
import { getPendingStakingOperationAmounts, getVote } from "../logic";
import { getCeloClient } from "../network/client";
import { getRegistryAddressFor } from "../network/registry";
import { getFeesSafetyBuffer } from "../tuning";
import { getCurrentCeloPreloadData } from "./preload";
import { CeloAccount, Transaction, TransactionStatus } from "../types";
import { isSameTokenAsFee, convertNumberDecimals, normalizeAndSubtract } from "./utils";

type CeloClient = ReturnType<typeof getCeloClient>;

/** The balances and the transaction facts every check reads. */
type StatusInputs = {
  account: CeloAccount;
  transaction: Transaction;
  useAllAmount: boolean;
  estimatedFees: BigNumber;
  /** Non-voting locked balance minus the pending votes. */
  totalNonVotingLockedBalance: BigNumber;
  /** Spendable balance minus the pending locks. */
  totalSpendableBalance: BigNumber;
  tokenAccount: TokenAccount | undefined;
  /** Whether the fees are paid in the currency being sent. */
  sameTokenAsFee: boolean;
};

const readStatusInputs = async (
  config: CeloCoinConfig,
  client: CeloClient,
  account: CeloAccount,
  transaction: Transaction,
): Promise<StatusInputs> => {
  const pendingOperationAmounts = getPendingStakingOperationAmounts(account);
  const lockedGoldAddress = await getRegistryAddressFor(config, "LockedGold");
  const nonvotingLockedGoldBalance = new BigNumber(
    (
      await client.readContract({
        address: lockedGoldAddress,
        abi: lockedGoldABI,
        functionName: "getAccountNonvotingLockedGold",
        args: [account.freshAddress as `0x${string}`],
      })
    ).toString(),
  );
  const subAccount = findSubAccountById(account, transaction.subAccountId || "");
  const tokenAccount = subAccount?.type === "TokenAccount" ? subAccount : undefined;

  return {
    account,
    transaction,
    useAllAmount: !!transaction.useAllAmount,
    estimatedFees: transaction.fees || new BigNumber(0),
    totalNonVotingLockedBalance: nonvotingLockedGoldBalance.minus(pendingOperationAmounts.vote),
    totalSpendableBalance: account.spendableBalance.minus(pendingOperationAmounts.lock),
    tokenAccount,
    sameTokenAsFee: isSameTokenAsFee(
      !!tokenAccount,
      tokenAccount?.token?.contractAddress,
      transaction.feeCurrencyUnwrapped,
    ),
  };
};

const tokenSendAllAmount = ({
  tokenAccount,
  estimatedFees,
  sameTokenAsFee,
}: StatusInputs & { tokenAccount: TokenAccount }): BigNumber => {
  if (!sameTokenAsFee) return tokenAccount.spendableBalance;
  const magnitude = tokenAccount.token.units[0].magnitude;
  return convertNumberDecimals(
    normalizeAndSubtract(tokenAccount.spendableBalance, estimatedFees, magnitude),
    magnitude,
  );
};

const sendAllAmount = (inputs: StatusInputs): BigNumber => {
  const { tokenAccount, sameTokenAsFee, totalSpendableBalance, estimatedFees } = inputs;
  if (tokenAccount) return tokenSendAllAmount({ ...inputs, tokenAccount });
  return sameTokenAsFee ? totalSpendableBalance.minus(estimatedFees) : totalSpendableBalance;
};

const useAllAmountValue = (inputs: StatusInputs): BigNumber => {
  const { account, transaction } = inputs;
  switch (transaction.mode) {
    case "unlock":
    case "vote":
      return inputs.totalNonVotingLockedBalance;
    case "revoke":
      return getVote(account, transaction.recipient, transaction.index)?.amount ?? new BigNumber(0);
    default:
      return sendAllAmount(inputs);
  }
};

const withdrawnAmount = ({ account, transaction }: StatusInputs): BigNumber => {
  const withdrawIndex = transaction.index || 0;
  return (
    account.celoResources?.pendingWithdrawals?.find(({ index }) => index === withdrawIndex)
      ?.value ?? new BigNumber(0)
  );
};

const computeAmount = (inputs: StatusInputs): BigNumber => {
  if (inputs.transaction.mode === "withdraw") return withdrawnAmount(inputs);
  const amount = inputs.useAllAmount
    ? useAllAmountValue(inputs)
    : new BigNumber(inputs.transaction.amount);
  return amount.lt(0) ? new BigNumber(0) : amount;
};

/**
 * Sending or locking the whole spendable balance leaves nothing for later staking fees. A token
 * send moves no CELO: its amount is in token units, so it never counts here.
 */
const isAllFundsSpent = (
  config: CeloCoinConfig,
  { account, transaction, totalSpendableBalance, tokenAccount }: StatusInputs,
  amount: BigNumber,
): boolean =>
  !tokenAccount &&
  ["send", "lock"].includes(transaction.mode) &&
  !!(
    account.celoResources?.lockedBalance.gt(0) ||
    !!account.celoResources?.pendingWithdrawals?.length
  ) &&
  (!!transaction.useAllAmount ||
    totalSpendableBalance.minus(amount).lt(getFeesSafetyBuffer(config)));

const isAmountRequired = (
  { transaction, useAllAmount }: StatusInputs,
  amount: BigNumber,
): boolean =>
  !["register", "withdraw", "activate"].includes(transaction.mode) &&
  amount.lte(0) &&
  !useAllAmount;

const isStakingMode = (mode: Transaction["mode"]): boolean =>
  mode === "unlock" || mode === "vote" || mode === "revoke";

const amountBalanceError = (
  inputs: StatusInputs,
  amount: BigNumber,
  totalSpent: BigNumber,
): Error | undefined => {
  const { account, transaction, tokenAccount, totalSpendableBalance, sameTokenAsFee } = inputs;
  let balance: BigNumber | undefined;
  let spent = amount;
  if (transaction.mode === "unlock" || transaction.mode === "vote") {
    balance = inputs.totalNonVotingLockedBalance;
  } else if (transaction.mode === "revoke") {
    balance = getVote(account, transaction.recipient, transaction.index)?.amount;
  } else {
    balance = tokenAccount ? tokenAccount.spendableBalance : totalSpendableBalance;
    spent = sameTokenAsFee ? totalSpent : amount;
  }
  return balance && spent.gt(balance) ? new NotEnoughBalance() : undefined;
};

/** Fees paid in another currency than the one sent must be covered by that currency. */
const feeBalanceError = (
  { tokenAccount, estimatedFees, totalSpendableBalance }: StatusInputs,
  feeTokenAccount: TokenAccount | null | undefined,
  feesForTotalSpent: BigNumber,
): Error | undefined => {
  if (feeTokenAccount) {
    return feesForTotalSpent.gt(feeTokenAccount.spendableBalance)
      ? new NotEnoughBalanceFees()
      : undefined;
  }
  // A token sent with fees in native CELO
  if (tokenAccount && estimatedFees.gt(totalSpendableBalance)) return new NotEnoughBalanceFees();
  return undefined;
};

/**
 * Groups with capacity ≤ 0 are filtered out during preload by getValidatorGroups(), so a recipient
 * absent from the preload list cannot receive votes. An empty list means the preload has not run
 * yet: the check is skipped to avoid false positives.
 */
const isVotableGroup = (recipient: string): boolean => {
  const { validatorGroups } = getCurrentCeloPreloadData();
  return (
    validatorGroups.length === 0 ||
    validatorGroups.some(vg => vg.address.toLowerCase() === recipient.toLowerCase())
  );
};

/**
 * During the Celo epoch-processing window the EpochManager blocks `Election.vote`
 * (onlyWhenNotBlocked), so on-chain estimation/broadcast reverts with an opaque
 * "RPC request failed". This probes the same isBlocked() condition the modifier checks.
 * A transient probe failure answers false: the sign-step guard in buildTransaction
 * remains the safety net.
 */
const isEpochProcessingActive = async (
  config: CeloCoinConfig,
  client: CeloClient,
  logger: CeloContext["logger"],
): Promise<boolean> => {
  try {
    const electionAddress = await getRegistryAddressFor(config, "Election");
    return await client.readContract({
      address: electionAddress,
      abi: electionABI,
      functionName: "isBlocked",
    });
  } catch (error) {
    // Do not block on a failed probe, but log it so a wrong registry address
    // or a decoding failure doesn't get swallowed silently.
    logger("celo/getTransactionStatus", "isBlocked probe failed", { error });
    return false;
  }
};

const sendRecipientError = (account: CeloAccount, recipient: string): Error | undefined => {
  if (!recipient) return new RecipientRequired();
  if (!isAddress(recipient)) {
    return new InvalidAddress("", { currencyName: account.currency.name });
  }
  return undefined;
};

/** The fees in the currency they are paid in, and the total spent in the sent currency. */
type Spent = {
  feeTokenAccount: TokenAccount | null | undefined;
  feesForTotalSpent: BigNumber;
  totalSpent: BigNumber;
};

const computeSpent = (
  { account, transaction, estimatedFees, sameTokenAsFee }: StatusInputs,
  amount: BigNumber,
): Spent => {
  const feeTokenAccount = findSubAccountById(account, transaction.feeCurrencyAccountId ?? "");
  const feesForTotalSpent = feeTokenAccount
    ? convertNumberDecimals(estimatedFees, feeTokenAccount.token.units[0].magnitude)
    : estimatedFees;
  // Fees count in the total only when paid in the sent currency: two currencies cannot be added.
  const totalSpent = sameTokenAsFee ? amount.plus(feesForTotalSpent) : amount;
  return { feeTokenAccount, feesForTotalSpent, totalSpent };
};

const checkBalances = (
  inputs: StatusInputs,
  amount: BigNumber,
  { feeTokenAccount, feesForTotalSpent, totalSpent }: Spent,
  errors: Record<string, Error>,
): void => {
  const balanceError = errors.amount ? undefined : amountBalanceError(inputs, amount, totalSpent);
  if (balanceError) errors.amount = balanceError;

  if (isStakingMode(inputs.transaction.mode) || errors.fees || inputs.sameTokenAsFee) return;
  const feeError = feeBalanceError(inputs, feeTokenAccount, feesForTotalSpent);
  if (feeError) errors.fees = feeError;
};

const checkVote = async (
  config: CeloCoinConfig,
  client: CeloClient,
  logger: CeloContext["logger"],
  { recipient }: Transaction,
  errors: Record<string, Error>,
): Promise<void> => {
  if (recipient && !errors.recipient && !isVotableGroup(recipient)) {
    errors.recipient = new CeloGroupNotVotable();
  }
  // Set on `amount` so it takes precedence over the balance checks and disables Continue.
  if (await isEpochProcessingActive(config, client, logger)) {
    errors.amount = new CeloEpochProcessingActive();
  }
};

const getTransactionStatusWith = async (
  config: CeloCoinConfig,
  logger: CeloContext["logger"],
  account: CeloAccount,
  transaction: Transaction,
): Promise<TransactionStatus> => {
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};

  if (account.freshAddress === transaction.recipient) {
    errors.recipient = new InvalidAddressBecauseDestinationIsAlsoSource();
  }

  if (!transaction.fees || !transaction.fees.gt(0)) {
    errors.fees = new FeeNotLoaded();
  }

  const client = getCeloClient(config);
  const inputs = await readStatusInputs(config, client, account, transaction);
  const amount = computeAmount(inputs);
  const debitedAmount = transaction.mode === "withdraw" ? new BigNumber(0) : amount;
  const spent = computeSpent(inputs, debitedAmount);

  if (isAllFundsSpent(config, inputs, amount)) {
    warnings.amount = new CeloAllFundsWarning();
  }

  if (isAmountRequired(inputs, amount)) {
    errors.amount = new AmountRequired();
  }

  checkBalances(inputs, debitedAmount, spent, errors);

  if (transaction.mode === "vote") {
    await checkVote(config, client, logger, transaction, errors);
  }

  if (transaction.mode === "send" && !errors.recipient) {
    const recipientError = sendRecipientError(account, transaction.recipient);
    if (recipientError) errors.recipient = recipientError;
  }

  return {
    errors,
    warnings,
    estimatedFees: spent.feesForTotalSpent,
    amount,
    totalSpent: spent.totalSpent,
    feeCurrencyAccountId: transaction.feeCurrencyAccountId,
  };
};

export const makeGetTransactionStatus =
  (
    context: CeloContext,
  ): AccountBridge<Transaction, CeloAccount, TransactionStatus>["getTransactionStatus"] =>
  async (account, transaction) =>
    getTransactionStatusWith(
      await context.config(account.currency.id),
      context.logger,
      account,
      transaction,
    );
