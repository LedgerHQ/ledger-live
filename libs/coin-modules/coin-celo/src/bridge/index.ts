import getAddressWrapper from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import {
  getSerializedAddressParameters,
  updateTransaction,
  makeAccountBridgeReceive,
  makeScanAccounts,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import type { CeloContext } from "../config";
import { CELO_DUMMY_ADDRESS } from "../constants";
import resolver from "../signer/hw-getAddress";
import { CeloSigner } from "../signer/signer";
import type { CeloAccount, Transaction, TransactionStatus } from "../types";
import { makeBroadcast } from "./broadcast";
import { createTransaction } from "./createTransaction";
import { makeEstimateMaxSpendable } from "./estimateMaxSpendable";
import { makeGetTransactionStatus } from "./getTransactionStatus";
import { getPreloadStrategy, makePreload, makeHydrate } from "./preload";
import { makePrepareTransaction } from "./prepareTransaction";
import { buildResilientIterateResult } from "./scanResilience";
import {
  assignFromAccountRaw,
  assignToAccountRaw,
  toOperationExtraRaw,
  fromOperationExtraRaw,
} from "./serialization";

import { buildSignOperation } from "./signOperation";
import { makeAccountSync, makeGetAccountShape } from "./synchronisation";
import { validateAddress } from "./validateAddress";

export function buildCurrencyBridge(
  signerContext: SignerContext<CeloSigner>,
  context: CeloContext,
): CurrencyBridge {
  const getAddress = resolver(signerContext, context);
  const getAddressFn = getAddressWrapper(getAddress);
  const scanAccounts = makeScanAccounts({
    getAccountShape: makeGetAccountShape(context),
    getAddressFn,
    buildIterateResult: buildResilientIterateResult(getAddressFn),
  });

  return {
    getPreloadStrategy,
    preload: makePreload(context),
    hydrate: makeHydrate(context),
    scanAccounts,
  };
}

export function buildAccountBridge(
  signerContext: SignerContext<CeloSigner>,
  context: CeloContext,
): AccountBridge<Transaction, CeloAccount, TransactionStatus> {
  const getAddress = resolver(signerContext, context);

  const receive = makeAccountBridgeReceive(getAddressWrapper(getAddress));
  const signOperation = buildSignOperation(signerContext, context);
  const getTransactionStatus = makeGetTransactionStatus(context);
  const prepareTransaction = makePrepareTransaction(context);

  return {
    estimateMaxSpendable: makeEstimateMaxSpendable({ prepareTransaction, getTransactionStatus }),
    createTransaction,
    updateTransaction,
    getTransactionStatus,
    prepareTransaction,
    sync: makeAccountSync(context),
    receive,
    signOperation,
    signRawOperation: () => {
      throw new Error("signRawOperation is not supported");
    },
    broadcast: makeBroadcast(context),
    getSerializedAddressParameters,
    assignFromAccountRaw,
    assignToAccountRaw,
    toOperationExtraRaw,
    fromOperationExtraRaw,
    validateAddress,
    getEstimationRecipient: () => CELO_DUMMY_ADDRESS,
  };
}

export function createBridges(signerContext: SignerContext<CeloSigner>, context: CeloContext) {
  return {
    currencyBridge: buildCurrencyBridge(signerContext, context),
    accountBridge: buildAccountBridge(signerContext, context),
  };
}
