import type {
  Balance,
  MemoNotSupported,
  TransactionIntent,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/types";
import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import {
  AmountRequired,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  NotEnoughBalanceBecauseDestinationNotCreated,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import BigNumber from "bignumber.js";
import type { PolkadotCoinConfig, PolkadotContext } from "../config";
import { PolkadotAllFundsWarning } from "../types";
import { isSameAccount } from "../common";
import polkadotAPI from "../network";
import { DEFAULT_STAKING_PROGRESS } from "../network/sidecar";
import {
  PolkadotBondMinimumAmount,
  PolkadotBondMinimumAmountWarning,
  PolkadotElectionClosed,
  PolkadotMaxUnbonding,
  PolkadotNoNominations,
  PolkadotNoUnlockedBalance,
  PolkadotNotValidator,
  PolkadotUnauthorizedOperation,
  PolkadotValidatorsRequired,
  type PolkadotOperationMode,
  type PolkadotTxData,
} from "../types";
import { EXISTENTIAL_DEPOSIT, MAX_UNLOCKINGS, getFeesSafetyBuffer } from "../constants";
import { loadPolkadotCrypto } from "./polkadot-crypto";
import { validateAddress } from "./validateAddress";

const POLKADOT_MODES: ReadonlySet<string> = new Set<PolkadotOperationMode>([
  "send",
  "bond",
  "unbond",
  "rebond",
  "withdrawUnbonded",
  "setController",
  "nominate",
  "chill",
  "claimReward",
]);

export function isPolkadotTxData(data: unknown): data is PolkadotTxData {
  return (
    typeof data === "object" &&
    data !== null &&
    "type" in data &&
    (data as { type: unknown }).type === "polkadot"
  );
}

export function resolvePolkadotMode(
  intent: TransactionIntent<MemoNotSupported, PolkadotTxData>,
): PolkadotOperationMode {
  if (isPolkadotTxData(intent.data) && intent.data.mode && POLKADOT_MODES.has(intent.data.mode)) {
    return intent.data.mode;
  }
  if (POLKADOT_MODES.has(intent.type)) {
    return intent.type as PolkadotOperationMode;
  }
  return "send";
}

export function maxStakingAmount(
  mode: PolkadotOperationMode,
  { spendable, bonded, unlocking }: { spendable: bigint; bonded: bigint; unlocking: bigint },
  fees: bigint,
  safetyBuffer: bigint,
): bigint {
  const maxByMode: Partial<Record<PolkadotOperationMode, bigint>> = {
    bond: spendable - fees - safetyBuffer,
    unbond: bonded - unlocking,
    rebond: unlocking,
  };
  const max = maxByMode[mode] ?? spendable - fees;
  return max > 0n ? max : 0n;
}

function spendableFromBalances(balances: Balance[]): bigint {
  const native = balances.find(b => b.asset.type === "native");
  if (!native) return 0n;
  const available = native.value - (native.locked ?? 0n);
  return available > 0n ? available : 0n;
}

export type PolkadotIntent = TransactionIntent<MemoNotSupported, PolkadotTxData>;

type Findings = { errors: Record<string, Error>; warnings: Record<string, Error> };

type PolkadotAccountInfo = Awaited<ReturnType<typeof polkadotAPI.getAccount>>;

type StakingFacts = {
  config: PolkadotCoinConfig;
  currencyId: string;
  txData: PolkadotTxData | undefined;
  accountInfo: PolkadotAccountInfo;
  amountBn: BigNumber;
  currentBonded: BigNumber;
  minimumBondBalance: BigNumber;
  minimumAmountToBond: BigNumber;
  unlockingBalance: BigNumber;
  unlockedBalance: BigNumber;
  isStash: boolean;
  isController: boolean;
};

const unauthorized = (): Findings => ({
  errors: { staking: new PolkadotUnauthorizedOperation() },
  warnings: {},
});

function bondMinimumWarning(facts: StakingFacts): Error {
  return new PolkadotBondMinimumAmountWarning("", {
    minimumBondBalance: formatCurrencyUnit(facts.config.unit, facts.minimumBondBalance, {
      showCode: true,
    }),
  });
}

function checkBond(facts: StakingFacts): Findings {
  const errors: Record<string, Error> = {};
  if (facts.amountBn.lt(facts.minimumAmountToBond)) {
    errors.amount = new PolkadotBondMinimumAmount("", {
      minimumBondAmount: formatCurrencyUnit(facts.config.unit, facts.minimumAmountToBond, {
        showCode: true,
      }),
    });
  }
  const chainSaysFirstBond = !facts.isStash;
  const isFirstBond = facts.txData?.isFirstBond ?? chainSaysFirstBond;
  if (isFirstBond !== chainSaysFirstBond || (isFirstBond && facts.isController)) {
    errors.staking = new PolkadotUnauthorizedOperation();
  }
  return { errors, warnings: {} };
}

function checkUnbond(facts: StakingFacts): Findings {
  const { amountBn, currentBonded, minimumBondBalance } = facts;
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};
  if (!facts.isController || !currentBonded.gt(0)) {
    errors.staking = new PolkadotUnauthorizedOperation();
  }
  if ((facts.accountInfo.unlockings?.length ?? 0) >= MAX_UNLOCKINGS) {
    errors.unbondings = new PolkadotMaxUnbonding();
  }
  if (amountBn.lte(0)) {
    errors.amount = new AmountRequired();
  } else if (amountBn.gt(currentBonded.minus(minimumBondBalance)) && amountBn.lt(currentBonded)) {
    warnings.amount = bondMinimumWarning(facts);
  } else if (amountBn.gt(currentBonded)) {
    errors.amount = new NotEnoughBalance();
  }
  return { errors, warnings };
}

function checkRebond(facts: StakingFacts): Findings {
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};
  if (!facts.isController) {
    errors.staking = new PolkadotUnauthorizedOperation();
  }
  if (facts.amountBn.lte(0)) {
    errors.amount = new AmountRequired();
  } else if (facts.amountBn.gt(facts.unlockingBalance)) {
    errors.amount = new NotEnoughBalance();
  } else if (facts.amountBn.lt(facts.minimumAmountToBond)) {
    warnings.amount = bondMinimumWarning(facts);
  }
  return { errors, warnings };
}

function checkWithdrawUnbonded(facts: StakingFacts): Findings {
  const errors: Record<string, Error> = {};
  if (!facts.isController) {
    errors.staking = new PolkadotUnauthorizedOperation();
  }
  if (facts.unlockedBalance.lte(0)) {
    errors.amount = new PolkadotNoUnlockedBalance();
  }
  return { errors, warnings: {} };
}

async function checkNominate(facts: StakingFacts): Promise<Findings> {
  if (!facts.isController) return unauthorized();
  const validators = facts.txData?.validators ?? [];
  if (validators.length === 0) {
    return { errors: { staking: new PolkadotValidatorsRequired() }, warnings: {} };
  }
  const notValidators = await polkadotAPI.verifyValidatorAddresses(
    facts.config,
    validators,
    facts.currencyId,
    facts.accountInfo.nominations?.map(nomination => nomination.address) ?? [],
  );
  return notValidators.length
    ? {
        errors: { staking: new PolkadotNotValidator(undefined, { validators: notValidators }) },
        warnings: {},
      }
    : { errors: {}, warnings: {} };
}

function checkChill(facts: StakingFacts): Findings {
  if (!facts.isController) return unauthorized();
  if (!facts.accountInfo.nominations) {
    return { errors: { staking: new PolkadotNoNominations() }, warnings: {} };
  }
  return { errors: {}, warnings: {} };
}

function checkSetController(facts: StakingFacts): Findings {
  return facts.isStash ? { errors: {}, warnings: {} } : unauthorized();
}

const STAKING_CHECKS: Partial<
  Record<PolkadotOperationMode, (facts: StakingFacts) => Findings | Promise<Findings>>
> = {
  bond: checkBond,
  unbond: checkUnbond,
  rebond: checkRebond,
  withdrawUnbonded: checkWithdrawUnbonded,
  nominate: checkNominate,
  chill: checkChill,
  setController: checkSetController,
};

async function recipientError(
  config: PolkadotCoinConfig,
  intent: PolkadotIntent,
): Promise<Error | undefined> {
  if (!intent.recipient) return new RecipientRequired("");
  if (isSameAccount(intent.sender, intent.recipient)) {
    return new InvalidAddressBecauseDestinationIsAlsoSource();
  }
  if (!(await validateAddress(config, intent.recipient))) {
    return new InvalidAddress("", { currencyName: config.name });
  }
  return undefined;
}

async function validateSend(
  config: PolkadotCoinConfig,
  currencyId: string,
  intent: PolkadotIntent,
  balances: Balance[],
  fees: bigint,
): Promise<TransactionValidation> {
  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};
  const spendableBalance = spendableFromBalances(balances);
  const requestedAmount = intent.useAllAmount ? spendableBalance - fees : intent.amount;
  const amount = requestedAmount < 0n ? 0n : requestedAmount;

  const recipient = await recipientError(config, intent);
  if (recipient) errors.recipient = recipient;

  const totalSpent = amount + fees;
  const amountRequired = amount <= 0n && !intent.useAllAmount;
  if (amountRequired) {
    errors.amount = new AmountRequired();
  } else if ((!intent.useAllAmount && spendableBalance === 0n) || totalSpent > spendableBalance) {
    errors.amount = new NotEnoughBalance();
  }

  const safetyBuffer = BigInt(getFeesSafetyBuffer(config).toFixed());
  const locked = balances.find(b => b.asset.type === "native")?.locked ?? 0n;
  if (
    !amountRequired &&
    locked > 0n &&
    (intent.useAllAmount || spendableBalance - totalSpent < safetyBuffer)
  ) {
    warnings.amount = new PolkadotAllFundsWarning();
  }

  const existentialDeposit = BigInt(EXISTENTIAL_DEPOSIT.toFixed());
  if (
    !recipient &&
    amount < existentialDeposit &&
    (await polkadotAPI.isNewAccount(config, intent.recipient, currencyId))
  ) {
    errors.amount = new NotEnoughBalanceBecauseDestinationNotCreated("", {
      minimalAmount: formatCurrencyUnit(config.unit, EXISTENTIAL_DEPOSIT, { showCode: true }),
    });
  }

  return { errors, warnings, estimatedFees: fees, amount, totalSpent };
}

function resolveStakingAmount(
  mode: PolkadotOperationMode,
  intent: PolkadotIntent,
  accountInfo: PolkadotAccountInfo,
  spendableBalance: bigint,
  fees: bigint,
  safetyBuffer: bigint,
): bigint {
  if (!intent.useAllAmount) return intent.amount < 0n ? 0n : intent.amount;
  return maxStakingAmount(
    mode,
    {
      spendable: spendableBalance,
      bonded: BigInt((accountInfo.lockedBalance ?? new BigNumber(0)).toFixed()),
      unlocking: BigInt((accountInfo.unlockingBalance ?? new BigNumber(0)).toFixed()),
    },
    fees,
    safetyBuffer,
  );
}

function spendError(
  mode: PolkadotOperationMode,
  current: Error | undefined,
  amounts: { stakingAmount: bigint; totalSpent: bigint; spendable: bigint; safetyBuffer: bigint },
): Error | undefined {
  const { stakingAmount, totalSpent, spendable, safetyBuffer } = amounts;
  let error = current;
  if ((mode === "bond" || mode === "unbond" || mode === "rebond") && stakingAmount <= 0n) {
    error = new AmountRequired();
  }
  if (mode === "bond" && spendable - totalSpent < safetyBuffer) {
    error = new NotEnoughBalance();
  }
  if (error?.name !== "AmountRequired" && totalSpent > spendable) {
    error = new NotEnoughBalance();
  }
  return error;
}

async function validateStaking(
  context: PolkadotContext,
  config: PolkadotCoinConfig,
  currencyId: string,
  mode: PolkadotOperationMode,
  intent: PolkadotIntent,
  balances: Balance[],
  fees: bigint,
): Promise<TransactionValidation> {
  const [staking, minimumBondBalance, accountInfo] = await Promise.all([
    polkadotAPI
      .getStakingProgress(context.logger, config, currencyId)
      .catch(() => DEFAULT_STAKING_PROGRESS),
    polkadotAPI.getMinimumBondBalance(config, currencyId).catch(() => new BigNumber(0)),
    polkadotAPI.getAccount(context.logger, config, intent.sender, currencyId),
  ]);

  const spendable = spendableFromBalances(balances);
  const safetyBuffer = BigInt(getFeesSafetyBuffer(config).toFixed());
  const stakingAmount = resolveStakingAmount(
    mode,
    intent,
    accountInfo,
    spendable,
    fees,
    safetyBuffer,
  );
  const unlockingBalance = accountInfo.unlockingBalance ?? new BigNumber(0);
  const currentBonded = (accountInfo.lockedBalance ?? new BigNumber(0)).minus(unlockingBalance);

  const findings = (await STAKING_CHECKS[mode]?.({
    config,
    currencyId,
    txData: isPolkadotTxData(intent.data) ? intent.data : undefined,
    accountInfo,
    amountBn: new BigNumber(stakingAmount.toString()),
    currentBonded,
    minimumBondBalance,
    minimumAmountToBond: BigNumber.max(0, minimumBondBalance.minus(currentBonded)),
    unlockingBalance,
    unlockedBalance: accountInfo.unlockedBalance ?? new BigNumber(0),
    isStash: !!accountInfo.controller,
    isController: !!accountInfo.stash,
  })) ?? { errors: {}, warnings: {} };

  const errors: Record<string, Error> = {
    ...(staking.electionClosed ? {} : { staking: new PolkadotElectionClosed() }),
    ...findings.errors,
  };
  const totalSpent = mode === "bond" ? stakingAmount + fees : fees;
  const amountError = spendError(mode, errors.amount, {
    stakingAmount,
    totalSpent,
    spendable,
    safetyBuffer,
  });
  if (amountError) errors.amount = amountError;

  return {
    errors,
    warnings: findings.warnings,
    estimatedFees: fees,
    amount: stakingAmount,
    totalSpent,
  };
}

export async function validateIntent(
  context: PolkadotContext,
  currencyId: string,
  intent: PolkadotIntent,
  balances: Balance[],
  fees: bigint,
): Promise<TransactionValidation> {
  await loadPolkadotCrypto();
  const config = await context.config();
  const mode = resolvePolkadotMode(intent);
  return mode === "send"
    ? validateSend(config, currencyId, intent, balances, fees)
    : validateStaking(context, config, currencyId, mode, intent, balances, fees);
}
