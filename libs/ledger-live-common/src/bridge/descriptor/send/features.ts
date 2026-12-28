import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type BigNumber from "bignumber.js";
import type { AccountResourcesUsed } from "../../generic-coin-framework/sponsored";
import { getSendDescriptor } from "../registry";
import type {
  BalanceTypeConfig,
  CoinControlConfig,
  CustomFeeConfig,
  FeeAssetsConfig,
  FeePresetOption,
  FeeUnitLabel,
  FlowEffect,
  NetworkFeesInfo,
  SelfTransferPolicy,
  SendDescriptor,
  TransactionPatch,
} from "../types";

export function resolveFeeUnitLabel(
  unitLabel: FeeUnitLabel | undefined,
  currency: CryptoOrTokenCurrency | undefined,
): string | undefined {
  if (typeof unitLabel === "function") {
    return currency ? unitLabel(currency) : undefined;
  }

  return unitLabel;
}

/** Builds a (currency) => T helper that reads from the send descriptor with a fallback when missing. */
function fromDescriptor<T>(
  getter: (d: SendDescriptor) => T | undefined | null,
  fallback: T,
): (currency: CryptoOrTokenCurrency | undefined) => T {
  return currency => {
    const d = getSendDescriptor(currency);
    return d ? (getter(d) ?? fallback) : fallback;
  };
}

const noCustomFeeConfig: CustomFeeConfig | null = null;
const noFeeAssetsConfig: FeeAssetsConfig | null = null;
const noCoinControlConfig: CoinControlConfig | null = null;
const noBalanceTypeConfig: BalanceTypeConfig | null = null;
const noRecipientAccountPatch = (): TransactionPatch => ({});
const noAmountEffects: readonly FlowEffect[] = [];
const defaultSelfTransferPolicy: SelfTransferPolicy = "impossible";
const noTrackingAttributes: Record<string, string> = {};

export const sendFeatures = {
  canSendMax: (currency: CryptoOrTokenCurrency | undefined): boolean => {
    const canSendMax = getSendDescriptor(currency)?.amount?.canSendMax;
    if (typeof canSendMax === "function") return currency ? canSendMax(currency) : true;
    return canSendMax ?? true;
  },
  hasMemo: fromDescriptor(d => d.inputs.memo != null, false),
  /**
   * Whether to offer a memo input for `recipient`. The recipient is required rather
   * than optional because a coin may restrict its memo to the recipients that can
   * carry one (Zcash's rides in a shielded output), and answering on the currency
   * alone is what offers an undeliverable memo.
   */
  hasMemoForRecipient: (
    currency: CryptoOrTokenCurrency | undefined,
    recipient: string,
  ): boolean => {
    const memo = getSendDescriptor(currency)?.inputs.memo;
    if (!memo) return false;
    return memo.appliesToRecipient?.(recipient) ?? true;
  },
  hasFeePresets: fromDescriptor(d => d.fees.hasPresets, false),
  hasCustomFees: fromDescriptor(d => d.fees.hasCustom, false),
  getCustomFeeConfig: fromDescriptor(d => d.fees.custom, noCustomFeeConfig),
  hasCustomAssets: fromDescriptor(d => d.fees.hasCustomAssets, false),
  getCustomAssetsConfig: fromDescriptor(d => d.fees.customAssets, noFeeAssetsConfig),
  hasCoinControl: fromDescriptor(d => d.fees.hasCoinControl, false),
  getCoinControlConfig: fromDescriptor(d => d.fees.coinControl, noCoinControlConfig),
  getFeePresetOptions: (
    currency: CryptoOrTokenCurrency | undefined,
    transaction: unknown,
  ): readonly FeePresetOption[] => {
    const d = getSendDescriptor(currency);
    return d?.fees.presets?.getOptions?.(transaction) ?? [];
  },
  shouldEstimateFeePresetsWithBridge: (
    currency: CryptoOrTokenCurrency | undefined,
    transaction: unknown,
  ): boolean => {
    const d = getSendDescriptor(currency);
    return d?.fees.presets?.shouldEstimateWithBridge?.(transaction) ?? false;
  },
  getFeePresetFallbackIds: (
    currency: CryptoOrTokenCurrency | undefined,
    _transaction: unknown,
  ): readonly string[] => {
    const d = getSendDescriptor(currency);
    return d?.fees.presets?.estimation?.fallbackPresetIds ?? [];
  },
  hasFeeRateLegend: (currency: CryptoOrTokenCurrency | undefined): boolean => {
    const d = getSendDescriptor(currency);
    return d?.fees.presets?.legend?.type === "feeRate";
  },
  canEstimateFeePresetsWithZeroAmount: (
    currency: CryptoOrTokenCurrency | undefined,
    transaction: unknown,
  ): boolean => {
    const d = getSendDescriptor(currency);
    const allowZeroAmount = d?.fees.presets?.estimation?.allowZeroAmount;

    if (typeof allowZeroAmount === "function") {
      return allowZeroAmount(transaction);
    }

    return allowZeroAmount ?? false;
  },
  getAmountEffects: fromDescriptor(d => d.amount?.effects, noAmountEffects),
  roundAmount: (currency: CryptoOrTokenCurrency | undefined, amount: BigNumber): BigNumber => {
    const roundAmount = getSendDescriptor(currency)?.amount?.roundAmount;
    return currency && roundAmount ? roundAmount(amount, currency) : amount;
  },
  getFeeCurrencyAccountId: (
    currency: CryptoOrTokenCurrency | undefined,
    transaction: unknown,
  ): string | null => {
    const d = getSendDescriptor(currency);
    return d?.fees.getFeeCurrencyAccountId?.(transaction) ?? null;
  },
  getNetworkFeesInfo: (
    currency: CryptoOrTokenCurrency | undefined,
    ctx: { transaction: unknown; status: unknown },
  ): NetworkFeesInfo | null => {
    const d = getSendDescriptor(currency);
    return d?.fees.getNetworkFeesInfo?.(ctx) ?? null;
  },
  getFeeResources: (
    currency: CryptoOrTokenCurrency | undefined,
    transaction: unknown,
  ): AccountResourcesUsed | null =>
    getSendDescriptor(currency)?.fees.getFeeResources?.(transaction) ?? null,
  rentChangesFee: (currency: CryptoOrTokenCurrency | undefined): boolean => {
    if (!currency) return false;
    return getSendDescriptor(currency)?.fees.rentChangesFee?.(currency) ?? false;
  },
  hasDefaultStrategy: fromDescriptor(d => d.fees.defaultStrategy != null, false),
  hasBalanceTypeStep: fromDescriptor(d => d.balanceType != null, false),
  getBalanceTypeConfig: fromDescriptor(d => d.balanceType, noBalanceTypeConfig),
  getRecipientAccountPatchBuilder: (
    currency: CryptoOrTokenCurrency | undefined,
  ): NonNullable<SendDescriptor["recipientAccount"]>["buildPatch"] =>
    getSendDescriptor(currency)?.recipientAccount?.buildPatch ?? noRecipientAccountPatch,
  getDefaultStrategyPatch: (
    currency: CryptoOrTokenCurrency | undefined,
  ): TransactionPatch | null => {
    return getSendDescriptor(currency)?.fees.defaultStrategy?.buildTransactionPatch() ?? null;
  },
  /**
   * Family-agnostic attributes (e.g. Zcash's `privacy`/`flow`) appended to every
   * send-flow page event. Never diverges from the descriptor's own hook: no
   * family or currency check lives here.
   */
  getTrackingAttributes: (
    currency: CryptoOrTokenCurrency | undefined,
    transaction: unknown,
  ): Record<string, string> => {
    const d = getSendDescriptor(currency);
    return d?.getTrackingAttributes?.(transaction) ?? noTrackingAttributes;
  },
  getMemoType: fromDescriptor(d => d.inputs.memo?.type, undefined),
  getMemoMaxLength: fromDescriptor(d => d.inputs.memo?.maxLength, undefined),
  getMemoMaxValue: fromDescriptor(d => d.inputs.memo?.maxValue, undefined),
  getMemoOptions: fromDescriptor(d => d.inputs.memo?.options, undefined),
  getMemoDefaultOption: fromDescriptor(d => d.inputs.memo?.defaultOption, undefined),
  supportsDomain: fromDescriptor(d => d.inputs.recipientSupportsDomain, false),
  getSelfTransferPolicy: fromDescriptor(d => d.selfTransfer, defaultSelfTransferPolicy),
  getUserRefusedTransactionErrorName: fromDescriptor(
    d => d.errors?.userRefusedTransaction,
    "TransactionRefusedOnDevice",
  ),
  isUserRefusedTransactionError: (
    currency: CryptoOrTokenCurrency | undefined,
    error: unknown,
  ): boolean => {
    if (!currency) return false;
    const errorName = sendFeatures.getUserRefusedTransactionErrorName(currency);
    return (
      error !== null && typeof error === "object" && "name" in error && error.name === errorName
    );
  },
};
