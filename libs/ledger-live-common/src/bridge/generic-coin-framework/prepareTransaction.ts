import type { Account, AccountBridge } from "@ledgerhq/types-live";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { getBridgeApi } from "./bridge";
import { isUtxoAccount } from "./account-module/host";
import { toAccountIntent } from "./account-module/intent";
import { accountModuleOf } from "./account-module/route";
import {
  bigNumberToBigIntDeep,
  computeUseAllAmount,
  feeParametersToJsonSafe,
  getNativeSpendableAfterPending,
  getPendingTokenSpent,
  toGasOptionsFromUnknown,
  toTransferFeeFromUnknown,
  transactionToIntent,
} from "./utils";
import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import isEqual from "lodash/isEqual";
import type { AssetInfo, FeeEstimation } from "@ledgerhq/coin-module-framework/api/types";
import { rateOf, sameUtxoNetworkInfo, utxoNetworkInfoOf } from "./account-module/utxoFees";
import { decodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { GenericTransaction } from "./types";

function bnEq(a: BigNumber | null | undefined, b: BigNumber | null | undefined): boolean {
  return !a && !b ? true : !a || !b ? false : a.eq(b);
}

function assetInfosFallback(transaction: GenericTransaction): {
  assetReference: string;
  assetOwner: string;
} {
  return {
    assetReference: transaction.assetReference ?? "",
    assetOwner: transaction.assetOwner ?? "",
  };
}

function isNumericLike(value: unknown): value is bigint | number | string {
  return typeof value === "bigint" || typeof value === "number" || typeof value === "string";
}

function propagateField(estimation: FeeEstimation, field: string, dest: GenericTransaction): void {
  const value = estimation?.parameters?.[field];

  switch (field) {
    case "type":
      if (!isNumericLike(value)) return;
      dest[field] = Number(value.toString());
      return;
    case "gasPrice":
    case "maxFeePerGas":
    case "maxPriorityFeePerGas":
      // Explicit null clears orphaned placeholders (e.g. maxFeePerGas: 0 from
      // createTransaction after a switch to legacy). Omitted (undefined) keeps
      // the existing value — parameters may simply not include the field.
      if (value === null) {
        dest[field] = null;
        return;
      }
      if (!isNumericLike(value)) return;
      dest[field] = new BigNumber(value.toString());
      return;
    case "storageLimit":
    case "gasLimit":
    case "additionalFees":
      if (!isNumericLike(value)) return;
      dest[field] = new BigNumber(value.toString());
      return;
    case "gasOptions": {
      const gasOptions = toGasOptionsFromUnknown(value);
      if (gasOptions) dest.gasOptions = gasOptions;
      return;
    }
    case "transferFee":
      // Assigned even when absent: a stale fee would reach the device screen.
      dest.transferFee = toTransferFeeFromUnknown(value);
      return;
    case "ownerTokenAccount":
    case "recipientTokenAccount":
    case "recipientWalletAddress":
    case "userInputType":
      dest[field] = typeof value === "string" ? value : undefined;
      return;
    case "stakeAccountRent":
      dest.stakeAccountRent = isNumericLike(value) ? new BigNumber(value.toString()) : undefined;
      return;
    default:
      return;
  }
}

export function genericPrepareTransaction(
  network: string,
  kind: string,
): AccountBridge<GenericTransaction>["prepareTransaction"] {
  return async (account, transaction) => {
    const bridgeApi = await getBridgeApi(account.currency, network);
    const bound = await accountModuleOf(account, kind, bridgeApi);

    const getAssetFromTokenForCurrency = bridgeApi.getAssetFromToken;
    const { assetReference, assetOwner } = getAssetFromTokenForCurrency
      ? await getAssetInfos(
          transaction,
          account.freshAddress,
          getAssetFromTokenForCurrency,
          account,
        )
      : assetInfosFallback(transaction);
    const customParametersFees = transaction.customFees?.parameters?.fees;

    /**
     * Ticking `useAllAmount` constantly resets the amount to 0. This is problematic
     * because some Blockchain need the actual transaction amount to compute the fees
     * (Example with EVM and ERC20 transactions)
     * In case of `useAllAmount` and token transaction, we read the token account spendable
     * balance instead.
     */
    let amount = transaction.amount;
    if (transaction.useAllAmount && transaction.subAccountId) {
      const subAccount = account.subAccounts?.find(acc => acc.id === transaction.subAccountId);
      if (subAccount) {
        const pendingTokenSpent = getPendingTokenSpent(subAccount.pendingOperations ?? []);
        amount = BigNumber.max(0, subAccount.spendableBalance.minus(pendingTokenSpent));
      }
    }

    // Pass any parameters that help estimating fees
    // This includes `assetOwner` and `assetReference` that are not used by some apps that only rely on `subAccountId`
    // TODO Remove `assetOwner` and `assetReference` in order to maintain one unique way of identifying the type of asset
    // https://ledgerhq.atlassian.net/browse/LIVE-24044
    const intentTransaction = { ...transaction, assetOwner, assetReference, amount };
    let estimateFees: (customFeesParameters: FeeEstimation["parameters"]) => Promise<FeeEstimation>;
    if (bound) {
      const intent = toAccountIntent(
        account,
        intentTransaction,
        bridgeApi.computeIntentType,
        bridgeApi.buildIntentData,
      );
      estimateFees = customFeesParameters =>
        bound.module.estimateFees(bound.context, bound.data, intent, { customFeesParameters });
    } else {
      const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
      const context = buildContext(account.currency.id);
      const intent = transactionToIntent(
        account,
        intentTransaction,
        bridgeApi.computeIntentType,
        intent => coinModuleApi.craftTransactionData(context, intent),
        bridgeApi.buildIntentData,
      );
      estimateFees = customFeesParameters =>
        coinModuleApi.estimateFees(context, intent, { customFeesParameters });
    }
    const isUtxo = isUtxoAccount(account.currency, account.xpub);
    // A bitcoin rate the user typed (`custom`) or a dApp gave (no strategy), priced as given.
    const customRate =
      isUtxo &&
      (transaction.feesStrategy === "custom" || !transaction.feesStrategy) &&
      transaction.feePerByte?.gt(0)
        ? transaction.feePerByte
        : undefined;
    const customFeesParameters = bigNumberToBigIntDeep({
      feesStrategy: customRate ? "custom" : (transaction.feesStrategy ?? undefined),
      feePerByte: customRate,
      sponsored: transaction.sponsored,
      gasPrice: transaction.gasPrice,
      maxFeePerGas: transaction.maxFeePerGas,
      maxPriorityFeePerGas: transaction.maxPriorityFeePerGas,
      gasLimit: transaction.customGasLimit,
      gasOptions: transaction.gasOptions,
    });

    let estimated: FeeEstimation | undefined;
    if (!customParametersFees || transaction.useAllAmount) {
      try {
        estimated = await estimateFees(customFeesParameters);
      } catch (error) {
        if (!bridgeApi.validatesRefusedEstimation) throw error;
        log("generic-coin-framework", "fee estimation failed", { error: String(error) });
        // A token send-max keeps the amount it was estimated with, so `validateIntent` checks the
        // same amount the estimation refused. A native send-max has none to keep: it needs the fee.
        const failedAmount =
          transaction.useAllAmount && transaction.subAccountId ? amount : transaction.amount;
        return withFailedEstimation(transaction, assetReference, assetOwner, failedAmount);
      }
    }
    const estimation: FeeEstimation = customParametersFees
      ? { value: BigInt(customParametersFees.toFixed()), parameters: estimated?.parameters }
      : (estimated as FeeEstimation);
    const fees = new BigNumber(estimation.value.toString());

    let nextAmount = transaction.amount;
    if (transaction.useAllAmount) {
      // token: full token balance (fees are paid in the native unit), else compute from the estimation
      nextAmount = transaction.subAccountId
        ? amount
        : computeUseAllAmount(estimation, getNativeSpendableAfterPending(account));
    }

    // Part of the identity check: the fee *value* can hold while the breakdown behind it moves (a
    // different recipient can change what a chain charges without changing the total), and a restored
    // transaction has persisted fees but no `feeParameters` — returning early leaves it stale or unset.
    // Normalised to a JSON-safe record (bigint → string) because this bag rides on the live
    // transaction the swap flow serialises with `JSON.stringify`, which throws on a raw bigint.
    const nextFeeParameters = feeParametersToJsonSafe(estimation.parameters);

    const networkInfo = isUtxo
      ? await utxoNetworkInfoOf(
          speed =>
            estimateFees({ ...customFeesParameters, feePerByte: undefined, feesStrategy: speed }),
          // A custom rate's estimate is not any preset's.
          { speed: customRate ? "custom" : transaction.feesStrategy, estimation: estimated },
        )
      : undefined;

    // As on develop: the rate of the chosen speed, or the custom rate as typed.
    const nextFeePerByte = isUtxo
      ? (customRate ?? rateOf(estimation, "feePerByte") ?? transaction.feePerByte)
      : undefined;

    const estimatedMemoValue = estimation.parameters?.memoValue;
    const estimatedMemoType = estimation.parameters?.memoType;
    const hasMemoToFill = typeof estimatedMemoValue === "string" && !transaction.memoValue;

    if (
      !hasMemoToFill &&
      bnEq(transaction.fees, fees) &&
      bnEq(transaction.amount, nextAmount) &&
      (transaction.assetReference ?? "") === assetReference &&
      (transaction.assetOwner ?? "") === assetOwner &&
      isEqual(transaction.feeParameters, nextFeeParameters) &&
      (networkInfo === undefined || sameUtxoNetworkInfo(transaction.networkInfo, networkInfo)) &&
      (!isUtxo || bnEq(transaction.feePerByte, nextFeePerByte)) &&
      !transaction.feesEstimationFailed
    ) {
      return transaction;
    }

    const next: GenericTransaction = {
      ...transaction,
      feesEstimationFailed: undefined,
      fees,
      amount: nextAmount,
      assetReference,
      assetOwner,
      customFees: {
        parameters: {
          fees: customParametersFees ? new BigNumber(customParametersFees.toString()) : undefined,
        },
      },
      // Assigned wholesale, never merged: an estimation returning no parameters clears the previous
      // figures rather than leaving them to be read as current for a new amount. A custom fee that
      // skips estimation clears them for the same reason — the breakdown belongs to a fee this
      // transaction no longer uses. A custom fee *with* send-max still estimates (the max amount
      // needs it), and keeps the breakdown that estimation produced.
      feeParameters: nextFeeParameters,
      ...(networkInfo ? { networkInfo } : {}),
      ...(isUtxo ? { feePerByte: nextFeePerByte } : {}),
    };

    // Propagate needed fields
    const fieldsToPropagate = [
      "type",
      "storageLimit",
      "gasPrice",
      // gas limit must not change in case it is custom
      ...(transaction.customGasLimit ? [] : ["gasLimit"]),
      "maxFeePerGas",
      "maxPriorityFeePerGas",
      "additionalFees",
      // Slow/medium/fast presets produced by the coin-module: surfaced as-is
      // so the UI can render fee presets without ever fetching them itself.
      // Families that don't produce them leave this untouched.
      "gasOptions",
      "transferFee",
      "stakeAccountRent",
      "ownerTokenAccount",
      "recipientTokenAccount",
      "recipientWalletAddress",
      "userInputType",
    ];

    for (const field of fieldsToPropagate) {
      propagateField(estimation, field, next);
    }

    if (hasMemoToFill) {
      next.memoValue = estimatedMemoValue;
      if (typeof estimatedMemoType === "string") next.memoType = estimatedMemoType;
    }

    return next;
  };
}

/**
 * Clears the fees of a previous estimation, so they are not shown as current next to the error
 * `validateIntent` reports. Returns the same reference when nothing changed: `useBridgeTransaction`
 * re-prepares on every new transaction reference, so a fresh object on each failure would loop.
 */
function withFailedEstimation(
  transaction: GenericTransaction,
  assetReference: string,
  assetOwner: string,
  amount: BigNumber,
): GenericTransaction {
  if (
    transaction.feesEstimationFailed &&
    transaction.fees == null &&
    transaction.feeParameters === undefined &&
    (transaction.assetReference ?? "") === assetReference &&
    (transaction.assetOwner ?? "") === assetOwner &&
    bnEq(transaction.amount, amount)
  ) {
    return transaction;
  }
  return {
    ...transaction,
    amount,
    fees: undefined,
    feeParameters: undefined,
    assetReference,
    assetOwner,
    feesEstimationFailed: true,
  };
}

function findTokenOfSubAccount(
  account: Account | undefined,
  subAccountId: string,
): TokenCurrency | undefined {
  const subAccount = account?.subAccounts?.find(sub => sub.id === subAccountId);
  return subAccount && "token" in subAccount ? subAccount.token : undefined;
}

export async function getAssetInfos(
  tr: GenericTransaction,
  owner: string,
  getAssetFromToken: (token: TokenCurrency, owner: string) => AssetInfo | undefined,
  account?: Account,
): Promise<{
  assetReference: string;
  assetOwner: string;
}> {
  if (tr.subAccountId) {
    // Matched in memory first: an id minted by a legacy bridge ends with the token account address,
    // which `decodeTokenAccountId` resolves neither by token id nor by contract address. Falling
    // back to a native asset there would craft an SPL transfer as a SOL one.
    const token =
      findTokenOfSubAccount(account, tr.subAccountId) ??
      (await decodeTokenAccountId(tr.subAccountId)).token;

    const asset = token && getAssetFromToken(token, owner);

    if (!asset) {
      log("generic-coin-framework", "cannot resolve the token of sub-account", {
        subAccountId: tr.subAccountId,
      });
      return assetInfosFallback(tr);
    }

    return {
      assetOwner: ("assetOwner" in asset && asset.assetOwner) || "",
      assetReference: ("assetReference" in asset && asset.assetReference) || "",
    };
  }
  return assetInfosFallback(tr);
}
