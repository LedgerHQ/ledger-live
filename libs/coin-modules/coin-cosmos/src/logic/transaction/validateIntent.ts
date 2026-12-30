import {
  Balance,
  FeeEstimation,
  MemoNotSupported,
  Stake,
  StakingTransactionIntent,
  StringMemo,
  TransactionIntent,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/index";
import {
  AmountRequired,
  FeeNotLoaded,
  FeeTooHigh,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import { log } from "@ledgerhq/logs";
import cryptoFactory from "../../chain/chain";
import { type CosmosCoinConfig } from "../../config";
import { CosmosAPI } from "../../network/Cosmos";
import {
  ClaimRewardsFeesWarning,
  CosmosDelegateAllFundsWarning,
  CosmosMemoTooLong,
  CosmosRedelegationInProgress,
  CosmosTooManyRedelegations,
  CosmosTooManyUnbondings,
  NotEnoughDelegationBalance,
  RecommendUndelegation,
  RedelegateDstValAddressRequired,
  ValAddressRequired,
} from "../../errors";
import {
  COSMOS_MAX_MEMO_LENGTH,
  COSMOS_MAX_REDELEGATIONS,
  COSMOS_MAX_UNBONDINGS,
} from "../../logic";
import { stakePrincipal } from "../staking/toStakes";
import { validateAddress } from "../validateAddress";

function clampPositive(value: bigint): bigint {
  return value > 0n ? value : 0n;
}

function validateMemoLength(intent: TransactionIntent<StringMemo | MemoNotSupported>) {
  const memo = "memo" in intent ? intent.memo : undefined;
  if (memo?.type !== "string") return undefined;

  const memoLength = Buffer.byteLength(memo.value, "utf-8");
  if (memoLength <= COSMOS_MAX_MEMO_LENGTH) return undefined;

  return new CosmosMemoTooLong("", {
    memoLength: memoLength.toString(),
    maxLength: COSMOS_MAX_MEMO_LENGTH.toString(),
  });
}

/**
 * Validate a transfer or staking intent in the Alpaca `TransactionValidation` shape. A leaner
 * reimplementation of the bridge `getTransactionStatus`, not a full mirror: it covers the core
 * recipient/amount/fee rules (plus `feeTooHigh` and claim-reward-fee warnings) and, for staking, the
 * delegation and unbonding rules read from the `stake` positions the balances carry. Redelegations
 * are not part of the balances: a redelegate intent reads them from the chain
 * ({@link validateRedelegations}). Staking → {@link validateStakingIntent}.
 */
export async function validateIntent(
  currencyId: string,
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
  balances: Balance[],
  customFees?: FeeEstimation,
  config?: CosmosCoinConfig,
): Promise<TransactionValidation> {
  // The framework hands over `transaction.fees ?? 0`, so an unprepared transaction is
  // indistinguishable from a zero fee by value alone. A zero fee is only a real estimate on a chain
  // that allows a zero gas price; anywhere else it means estimation has not run yet.
  const feesLoaded =
    customFees !== undefined &&
    (customFees.value > 0n || cryptoFactory(currencyId, config).minGasPrice === 0);

  const memoError = validateMemoLength(intent);

  if (intent.intentType === "staking") {
    const result = validateStakingIntent(
      currencyId,
      intent as StakingTransactionIntent,
      balances,
      customFees?.value ?? 0n,
      feesLoaded,
      config,
    );
    if (memoError) result.errors.transaction = memoError;
    if (!result.errors.redelegation) {
      const redelegationError = await validateRedelegations(
        currencyId,
        intent as StakingTransactionIntent,
        config,
      );
      if (redelegationError) result.errors.redelegation = redelegationError;
    }
    return result;
  }

  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};
  const estimatedFees = customFees?.value ?? 0n;

  if (!feesLoaded) {
    errors.fees = new FeeNotLoaded();
  }

  if (!intent.recipient) {
    errors.recipient = new RecipientRequired("");
  } else if (intent.sender === intent.recipient) {
    errors.recipient = new InvalidAddressBecauseDestinationIsAlsoSource();
  } else if (!(await validateAddress(intent.recipient, { currencyId }))) {
    errors.recipient = new InvalidAddress();
  }

  if (memoError) {
    errors.transaction = memoError;
  }

  const native = balances.find(b => b.asset.type === "native");
  const available = (native?.value ?? 0n) - (native?.locked ?? 0n);

  const amount = intent.useAllAmount ? clampPositive(available - estimatedFees) : intent.amount;

  if (amount <= 0n) {
    // useAllAmount with nothing left after fees is insufficient balance, not a missing amount.
    errors.amount = intent.useAllAmount ? new NotEnoughBalance() : new AmountRequired();
  } else if (amount + estimatedFees > available) {
    errors.amount = new NotEnoughBalance();
  }

  if (amount > 0n && estimatedFees * 10n > amount) {
    warnings.feeTooHigh = new FeeTooHigh();
  }

  // Draining the liquid balance leaves nothing to cover the fees of a later (un)delegation.
  if (intent.useAllAmount && hasDelegation(balances)) {
    warnings.amount = new RecommendUndelegation();
  }

  const totalSpent = amount + estimatedFees;

  return { errors, warnings, estimatedFees, amount, totalSpent };
}

const isDelegation = (stake: Stake) => stake.state === "active" || stake.state === "activating";
const hasDelegation = (balances: Balance[]) =>
  balances.some(balance => balance.stake !== undefined && isDelegation(balance.stake));
const isUnbonding = (stake: Stake) =>
  stake.state === "deactivating" || stake.state === "withdrawable";

/**
 * The account-state rules the bridge `getTransactionStatus` enforced from `stakingResources`, read
 * here from the `stake` positions the framework appends to the balances: an undelegate or redelegate
 * cannot exceed what is delegated to the source validator, and an undelegate needs a free unbonding
 * slot. As in the bridge, a validator with no delegation is not flagged here.
 */
function validateAccountStakingRules(
  intent: StakingTransactionIntent,
  balances: Balance[],
): Record<string, Error> {
  const errors: Record<string, Error> = {};
  const stakes = balances.flatMap(balance => (balance.stake ? [balance.stake] : []));

  if (intent.mode === "undelegate" || intent.mode === "redelegate") {
    const delegation = stakes.find(
      stake => isDelegation(stake) && stake.delegate === intent.valAddress,
    );
    if (delegation && stakePrincipal(delegation) < intent.amount) {
      errors[intent.mode === "undelegate" ? "unbonding" : "redelegation"] =
        new NotEnoughDelegationBalance();
    }
  }

  // The SDK caps unbonding entries per delegator/validator pair, not per account.
  if (
    intent.mode === "undelegate" &&
    stakes.filter(stake => isUnbonding(stake) && stake.delegate === intent.valAddress).length >=
      COSMOS_MAX_UNBONDINGS
  ) {
    errors.unbonding = new CosmosTooManyUnbondings();
  }

  return errors;
}

/**
 * The redelegation rules the bridge `getTransactionStatus` enforced from `stakingResources`: at most
 * {@link COSMOS_MAX_REDELEGATIONS} pending redelegations, and none away from a validator still
 * receiving one (the SDK refuses transitive redelegations). A failed lookup does not block the
 * transaction: the chain enforces the same rules at broadcast.
 */
async function validateRedelegations(
  currencyId: string,
  intent: StakingTransactionIntent,
  config?: CosmosCoinConfig,
): Promise<Error | undefined> {
  if (intent.mode !== "redelegate" || !intent.valAddress || !config) return undefined;

  let redelegations;
  try {
    redelegations = await new CosmosAPI(currencyId, undefined, config).getRedelegationsWithQueued(
      intent.sender,
      config.denom,
    );
  } catch (error) {
    log("cosmos/validateIntent", "failed to fetch redelegations", { error });
    return undefined;
  }

  if (redelegations.length >= COSMOS_MAX_REDELEGATIONS) {
    return new CosmosTooManyRedelegations();
  }
  const now = new Date();
  if (
    redelegations.some(
      redelegation =>
        redelegation.validatorDstAddress === intent.valAddress && redelegation.completionDate > now,
    )
  ) {
    return new CosmosRedelegationInProgress();
  }
  return undefined;
}

/**
 * Validate a staking intent: the validator address must be present and carry the chain's valoper
 * prefix (and a destination validator for redelegate); `claimReward` carries no amount and must not
 * error on that. A claim/compound whose fee exceeds the reward being claimed raises `claimRewardsFee`.
 */
function validateStakingIntent(
  currencyId: string,
  intent: StakingTransactionIntent,
  balances: Balance[],
  estimatedFees: bigint,
  feesLoaded: boolean,
  config?: CosmosCoinConfig,
): TransactionValidation {
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};

  const validatorPrefix = cryptoFactory(currencyId, config).validatorPrefix;

  if (!intent.valAddress) {
    errors.valAddress = new ValAddressRequired();
  } else if (!intent.valAddress.startsWith(validatorPrefix)) {
    errors.valAddress = new InvalidAddress();
  }
  if (intent.mode === "redelegate") {
    if (!intent.dstValAddress) {
      errors.dstValAddress = new RedelegateDstValAddressRequired();
    } else if (intent.dstValAddress === intent.valAddress) {
      errors.dstValAddress = new InvalidAddressBecauseDestinationIsAlsoSource();
    } else if (!intent.dstValAddress.startsWith(validatorPrefix)) {
      errors.dstValAddress = new InvalidAddress();
    }
  }

  Object.assign(errors, validateAccountStakingRules(intent, balances));

  const native = balances.find(b => b.asset.type === "native");
  const available = (native?.value ?? 0n) - (native?.locked ?? 0n);

  const isClaimReward = intent.mode === "claimReward";
  const amount = isClaimReward ? 0n : intent.amount;

  // Delegate spends amount + fees; other staking ops move staked funds, so only the fee is covered.
  const totalSpent = intent.mode === "delegate" ? amount + estimatedFees : estimatedFees;
  if (!isClaimReward && amount <= 0n) {
    errors.amount = new AmountRequired();
  } else if (totalSpent > available) {
    errors.amount = new NotEnoughBalance();
  }

  if (!feesLoaded) {
    errors.fees = new FeeNotLoaded();
  }

  if (intent.mode === "delegate" && intent.useAllAmount && !errors.amount) {
    warnings.amount = new CosmosDelegateAllFundsWarning();
  }

  // The fee eats the reward: the bridge compares against pendingRewards, which the Alpaca inputs
  // don't carry — so, like coin-evm's validateIntent, compare the fee against the intent amount.
  if (
    (intent.mode === "claimReward" || intent.mode === "compoundReward") &&
    intent.amount > 0n &&
    estimatedFees > intent.amount
  ) {
    warnings.claimRewardsFee = new ClaimRewardsFeesWarning();
  }

  return { errors, warnings, estimatedFees, amount, totalSpent };
}
