import type {
  Balance,
  CraftedTransaction,
  FeeEstimation,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/index";
import BigNumber from "bignumber.js";
import type { PolkadotCoinConfig, PolkadotContext } from "../config";
import { POLKADOT_NULL_ADDRESS, getFeesSafetyBuffer } from "../constants";
import polkadotAPI from "../network";
import type { PolkadotOperationMode, PolkadotTxData } from "../types";
import { craftTransaction, type CreateExtrinsicArg } from "./craftTransaction";
import { estimateFees } from "./estimateFees";
import { getNextSequence } from "./getNextSequence";
import { resolveSignPayload, serializeCraftedTransaction } from "./signTransaction";
import {
  isPolkadotTxData,
  maxStakingAmount,
  resolvePolkadotMode,
  validateIntent,
  type PolkadotIntent,
} from "./validateIntent";

const STAKING_MAX_MODES: ReadonlySet<string> = new Set(["bond", "unbond", "rebond"]);

async function fieldsFromAccount(
  context: PolkadotContext,
  config: PolkadotCoinConfig,
  currencyId: string,
  intent: PolkadotIntent,
  mode: PolkadotOperationMode,
  txData: PolkadotTxData | undefined,
  fees: bigint,
): Promise<{ isFirstBond?: boolean; numSlashingSpans?: number; amount?: bigint }> {
  const needsMaxLookup = intent.useAllAmount && STAKING_MAX_MODES.has(mode);
  const needsFirstBondLookup = mode === "bond" && txData?.isFirstBond === undefined;
  const needsSlashingSpansLookup =
    mode === "withdrawUnbonded" && txData?.numSlashingSpans === undefined;
  if (!needsMaxLookup && !needsFirstBondLookup && !needsSlashingSpansLookup) return {};

  const accountInfo = await polkadotAPI.getAccount(
    context.logger,
    config,
    intent.sender,
    currencyId,
  );
  return {
    ...(needsFirstBondLookup && { isFirstBond: !accountInfo.controller }),
    ...(needsSlashingSpansLookup && { numSlashingSpans: accountInfo.numSlashingSpans ?? 0 }),
    ...(needsMaxLookup && {
      amount: maxStakingAmount(
        mode,
        {
          spendable: BigInt(accountInfo.spendableBalance.toFixed()),
          bonded: BigInt((accountInfo.lockedBalance ?? new BigNumber(0)).toFixed()),
          unlocking: BigInt((accountInfo.unlockingBalance ?? new BigNumber(0)).toFixed()),
        },
        fees,
        BigInt(getFeesSafetyBuffer(config).toFixed()),
      ),
    }),
  };
}

async function resolveExtrinsicArg(
  context: PolkadotContext,
  config: PolkadotCoinConfig,
  currencyId: string,
  intent: PolkadotIntent,
  forEstimation: boolean,
  fees = 0n,
): Promise<CreateExtrinsicArg> {
  assertSupportedIntent(intent);
  const mode = resolvePolkadotMode(intent);
  const txData = isPolkadotTxData(intent.data) ? intent.data : undefined;
  const fromAccount = await fieldsFromAccount(
    context,
    config,
    currencyId,
    intent,
    mode,
    txData,
    fees,
  );
  const amount = fromAccount.amount ?? (forEstimation && intent.amount < 0n ? 0n : intent.amount);

  return {
    mode,
    amount: new BigNumber(amount.toString()),
    recipient: forEstimation ? POLKADOT_NULL_ADDRESS : intent.recipient || "",
    isFirstBond: fromAccount.isFirstBond ?? txData?.isFirstBond ?? false,
    validators: forEstimation
      ? (txData?.validators ?? []).map(() => POLKADOT_NULL_ADDRESS)
      : txData?.validators,
    useAllAmount: intent.useAllAmount,
    rewardDestination: txData?.rewardDestination,
    numSlashingSpans: fromAccount.numSlashingSpans ?? txData?.numSlashingSpans,
    era: txData?.era,
  };
}

function assertSupportedIntent(intent: PolkadotIntent): void {
  if (intent.asset.type !== "native") {
    throw new Error("only native assets are supported");
  }
  if (intent.intentType === "staking" && resolvePolkadotMode(intent) === "send") {
    throw new Error(`unsupported staking intent: ${intent.type}`);
  }
}

async function resolveNonce(
  config: PolkadotCoinConfig,
  currencyId: string,
  intent: PolkadotIntent,
): Promise<number> {
  return Number(intent.sequence ?? (await getNextSequence(config, currencyId, intent.sender)));
}

export async function craftIntent(
  context: PolkadotContext,
  currencyId: string,
  transactionIntent: PolkadotIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const config = await context.config();
  const bondsTheMaximum =
    transactionIntent.useAllAmount && resolvePolkadotMode(transactionIntent) === "bond";
  const fees = bondsTheMaximum
    ? (customFees?.value ?? (await estimateIntent(context, currencyId, transactionIntent)).value)
    : 0n;
  const extrinsicArg = await resolveExtrinsicArg(
    context,
    config,
    currencyId,
    transactionIntent,
    false,
    fees,
  );
  const nonce = await resolveNonce(config, currencyId, transactionIntent);
  const coreTx = await craftTransaction(
    config,
    transactionIntent.sender,
    nonce,
    extrinsicArg,
    currencyId,
  );
  const { unsigned, payload, metadataBlob } = await resolveSignPayload(config, coreTx, currencyId);
  return {
    transaction: serializeCraftedTransaction(unsigned, payload, metadataBlob),
  };
}

export async function estimateIntent(
  context: PolkadotContext,
  currencyId: string,
  transactionIntent: PolkadotIntent,
): Promise<FeeEstimation> {
  const config = await context.config();
  const extrinsicArg = await resolveExtrinsicArg(
    context,
    config,
    currencyId,
    transactionIntent,
    true,
  );
  const nonce = await resolveNonce(config, currencyId, transactionIntent);
  const tx = await craftTransaction(
    config,
    transactionIntent.sender,
    nonce,
    extrinsicArg,
    currencyId,
  );
  const value = await estimateFees(config, tx, currencyId);
  if (!transactionIntent.useAllAmount || !STAKING_MAX_MODES.has(extrinsicArg.mode)) {
    return { value };
  }
  const maxBeforeFees = BigInt(extrinsicArg.amount.toFixed());
  const amount = extrinsicArg.mode === "bond" ? maxBeforeFees - value : maxBeforeFees;
  return { value, parameters: { amount: amount > 0n ? amount : 0n } };
}

export async function validateIntentWithFees(
  context: PolkadotContext,
  currencyId: string,
  transactionIntent: PolkadotIntent,
  balances: Balance[],
  customFees?: FeeEstimation,
): Promise<TransactionValidation> {
  assertSupportedIntent(transactionIntent);
  const estimatedFees =
    customFees?.value ?? (await estimateIntent(context, currencyId, transactionIntent)).value;
  return validateIntent(context, currencyId, transactionIntent, balances, estimatedFees);
}

export function craftIntentData(intent: PolkadotIntent): PolkadotTxData {
  if (isPolkadotTxData(intent.data)) {
    return intent.data;
  }
  return {
    type: "polkadot",
    mode: resolvePolkadotMode(intent),
  };
}
