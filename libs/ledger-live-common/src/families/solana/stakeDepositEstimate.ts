import BigNumber from "bignumber.js";
import type { Account, Operation } from "@ledgerhq/types-live";
import { getAccountBridge } from "../../bridge/impl";
import {
  computeUseAllAmount,
  getNativeSpendableAfterPending,
} from "../../bridge/generic-coin-framework/utils";
import {
  computeSolanaStakeAmounts,
  readSolanaStakeAmountInputs,
  type SolanaStakeAmountInputs,
} from "./stakeLimits";
import { createStakeAccountTransaction } from "./transactions";

export type SolanaStakeDepositEstimateFailure =
  | "balance_unavailable"
  | "rent_unavailable"
  | "fee_unavailable"
  | "unstake_reserve_unavailable"
  | "candidate_refused";

export class SolanaStakeDepositEstimateError extends Error {
  readonly reason: SolanaStakeDepositEstimateFailure;

  constructor(reason: SolanaStakeDepositEstimateFailure) {
    super(`The stake deposit estimate is unavailable (${reason})`);
    this.name = "SolanaStakeDepositEstimateError";
    this.reason = reason;
  }
}

const BELOW_MINIMUM_DELEGATION = "SolanaStakeAccountAmountTooLow";
const MAX_SAFE_LAMPORTS = new BigNumber(Number.MAX_SAFE_INTEGER.toString());

type PreparedStakeTransaction = {
  fees?: BigNumber | null;
  stakeAccountRent?: BigNumber;
  feeParameters?: Record<string, unknown>;
};

type PricedStake = { fee: BigNumber; feeWithUnstakeReserve: BigNumber; rent: BigNumber };

function asLamports(value: unknown): BigNumber | undefined {
  const isNumeric =
    BigNumber.isBigNumber(value) ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "bigint";
  if (!isNumeric) return undefined;
  const lamports = new BigNumber(value.toString());
  return lamports.isInteger() && lamports.gte(0) ? lamports : undefined;
}

function isPositive(value: BigNumber | undefined): value is BigNumber {
  return value !== undefined && value.gt(0);
}

function unavailable(reason: SolanaStakeDepositEstimateFailure): never {
  throw new SolanaStakeDepositEstimateError(reason);
}

function assertBalancesAvailable({ spendableBalance, pendingOperations }: Account): void {
  const hasSpendable = BigNumber.isBigNumber(spendableBalance) && spendableBalance.isFinite();
  if (!hasSpendable || !Array.isArray(pendingOperations)) unavailable("balance_unavailable");
}

function assertInputsAvailable({ rent, maxSpendable }: SolanaStakeAmountInputs): void {
  if (!isPositive(asLamports(rent))) unavailable("rent_unavailable");
  if (asLamports(maxSpendable) === undefined) unavailable("balance_unavailable");
}

function readPricedStake(prepared: PreparedStakeTransaction): PricedStake {
  if (prepared.feeParameters?.defaultFeeUsed === true) return unavailable("fee_unavailable");
  const fee = asLamports(prepared.fees);
  if (!isPositive(fee)) return unavailable("fee_unavailable");
  const feeWithUnstakeReserve = asLamports(prepared.feeParameters?.reserve);
  if (!feeWithUnstakeReserve?.gt(fee)) return unavailable("unstake_reserve_unavailable");
  const rent = asLamports(prepared.stakeAccountRent);
  if (!isPositive(rent)) return unavailable("rent_unavailable");
  return { fee, feeWithUnstakeReserve, rent };
}

function isPendingStakeCreation({ type, value }: Operation): boolean {
  return type === "DELEGATE" && value.gt(0);
}

function amountBoundOfPricedStake(
  account: Account,
  inputs: SolanaStakeAmountInputs,
  { fee, feeWithUnstakeReserve, rent }: PricedStake,
): BigNumber {
  const feesToUnstake = feeWithUnstakeReserve.minus(fee);
  const pendingStakeCreations = account.pendingOperations.filter(isPendingStakeCreation).length;
  const reserve = feeWithUnstakeReserve.plus(feesToUnstake.times(pendingStakeCreations));
  const maxSpendable = computeUseAllAmount(
    {
      value: BigInt(fee.toFixed()),
      parameters: { reserve: BigInt(reserve.toFixed()) },
    },
    getNativeSpendableAfterPending(account),
  );
  return computeSolanaStakeAmounts({ ...inputs, rent, maxSpendable }).maxStakeable;
}

function assertDepositIsSafeInteger(amount: BigNumber, rent: BigNumber): void {
  if (amount.plus(rent).gt(MAX_SAFE_LAMPORTS)) unavailable("candidate_refused");
}

function assertAmountAccepted(refusal: Error | undefined): void {
  if (refusal && refusal.name !== BELOW_MINIMUM_DELEGATION) unavailable("candidate_refused");
}

export async function estimateSolanaStakeDepositMax(account: Account): Promise<BigNumber> {
  assertBalancesAvailable(account);
  const bridge = await getAccountBridge(account);
  const draft = bridge.updateTransaction(
    bridge.createTransaction(account),
    createStakeAccountTransaction(""),
  );

  const inputs = await readSolanaStakeAmountInputs(account, bridge, draft);
  assertInputsAvailable(inputs);
  const { maxStakeable } = computeSolanaStakeAmounts(inputs);
  if (maxStakeable.isZero()) return maxStakeable;

  const prepared: PreparedStakeTransaction = await bridge.prepareTransaction(
    account,
    bridge.updateTransaction(draft, { amount: maxStakeable }),
  );
  const priced = readPricedStake(prepared);
  const amount = amountBoundOfPricedStake(account, inputs, priced);
  if (amount.isZero()) return amount;
  assertDepositIsSafeInteger(amount, priced.rent);

  const status = await bridge.getTransactionStatus(
    account,
    bridge.updateTransaction(prepared, { amount }),
  );
  assertAmountAccepted(status.errors.amount);
  return amount;
}
