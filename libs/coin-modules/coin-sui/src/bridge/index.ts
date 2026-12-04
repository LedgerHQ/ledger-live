import getAddressWrapper from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import {
  getSerializedAddressParameters,
  updateTransaction,
  makeAccountBridgeReceive,
  makeScanAccounts,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import type { SuiContext } from "../config";
import { SUI_DUMMY_ADDRESS } from "../constants";
import { getAddress as signerGetAddress } from "../signer";
import { SuiAccount, SuiSigner, TransactionStatus, type Transaction } from "../types";
import { makeBroadcast } from "./broadcast";
import { createTransaction } from "./createTransaction";
import { makeEstimateMaxSpendable } from "./estimateMaxSpendable";
import { fromOperationExtraRaw, toOperationExtraRaw } from "./formatters";
import { getTransactionStatus } from "./getTransactionStatus";
import { makeGetFeesForTransaction } from "./getFeesForTransaction";
import { hydrate, makeGetPreloadStrategy, makePreload } from "./preload";
import { makePrepareTransaction } from "./prepareTransaction";
import { assignFromAccountRaw, assignToAccountRaw } from "./serialization";
import { buildSignOperation } from "./signOperation";
import { buildSignRawOperation } from "./signRawOperation";
import { makeAccountSync, makeGetAccountShape } from "./synchronisation";
import { validateAddress } from "./validateAddress";

function buildCurrencyBridge(
  signerContext: SignerContext<SuiSigner>,
  context: SuiContext,
): CurrencyBridge {
  const getAddress = signerGetAddress(signerContext, context.logger);

  const scanAccounts = makeScanAccounts({
    getAccountShape: makeGetAccountShape(context),
    getAddressFn: getAddressWrapper(getAddress),
  });

  return {
    getPreloadStrategy: makeGetPreloadStrategy(context),
    preload: makePreload(context),
    hydrate,
    scanAccounts,
  };
}

function buildAccountBridge(
  signerContext: SignerContext<SuiSigner>,
  context: SuiContext,
): AccountBridge<Transaction, SuiAccount, TransactionStatus> {
  const getAddress = signerGetAddress(signerContext, context.logger);

  const receive = makeAccountBridgeReceive(getAddressWrapper(getAddress));
  const signOperation = buildSignOperation(signerContext, context);
  const getFeesForTransaction = makeGetFeesForTransaction(context);

  return {
    estimateMaxSpendable: makeEstimateMaxSpendable(getFeesForTransaction),
    createTransaction,
    updateTransaction,
    getTransactionStatus,
    prepareTransaction: makePrepareTransaction(getFeesForTransaction),
    sync: makeAccountSync(context),
    receive,
    signOperation,
    signRawOperation: buildSignRawOperation(signerContext, context),
    broadcast: makeBroadcast(context),
    assignFromAccountRaw,
    assignToAccountRaw,
    fromOperationExtraRaw,
    toOperationExtraRaw,
    getSerializedAddressParameters,
    validateAddress,
    getEstimationRecipient: () => SUI_DUMMY_ADDRESS,
  };
}

export function createBridges(signerContext: SignerContext<SuiSigner>, context: SuiContext) {
  return {
    currencyBridge: buildCurrencyBridge(signerContext, context),
    accountBridge: buildAccountBridge(signerContext, context),
  };
}
