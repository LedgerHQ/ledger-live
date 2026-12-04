import getAddressWrapper from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import {
  getSerializedAddressParameters,
  makeAccountBridgeReceive,
  makeScanAccounts,
  updateTransaction,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { GetAccountShape } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";

import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import { makeBroadcast } from "../broadcast";
import type { TonContext } from "../config";
import { TON_DUMMY_ADDRESS } from "../constants";
import createTransaction from "../createTransaction";
import { makeEstimateMaxSpendable } from "../estimateMaxSpendable";
import { makeGetTransactionStatus } from "../getTransactionStatus";
import resolver from "../hw-getAddress";
import { makePrepareTransaction } from "../prepareTransaction";
import { buildSignOperation } from "../signOperation";
import { TonSigner } from "../signer";
import { makeAccountSync, makeGetAccountShape } from "../synchronisation";
import type { TonAccount, Transaction } from "../types";
import { validateAddress } from "../validateAddress";

export function buildCurrencyBridge(
  signerContext: SignerContext<TonSigner>,
  getAccountShape: GetAccountShape<TonAccount>,
): CurrencyBridge {
  const getAddress = resolver(signerContext);

  const scanAccounts = makeScanAccounts({
    getAccountShape,
    getAddressFn: getAddress,
  });

  return {
    scanAccounts,
  };
}

export function buildAccountBridge(
  signerContext: SignerContext<TonSigner>,
  context: TonContext,
  getAccountShape: GetAccountShape<TonAccount>,
): AccountBridge<Transaction, TonAccount> {
  const getAddress = resolver(signerContext);

  const receive = makeAccountBridgeReceive(getAddressWrapper(getAddress));
  const signOperation = buildSignOperation(signerContext, context);

  return {
    estimateMaxSpendable: makeEstimateMaxSpendable(context),
    getEstimationRecipient: () => TON_DUMMY_ADDRESS,
    createTransaction,
    updateTransaction,
    getTransactionStatus: makeGetTransactionStatus(context),
    prepareTransaction: makePrepareTransaction(context),
    sync: makeAccountSync(getAccountShape),
    receive,
    signOperation,
    signRawOperation: () => {
      throw new Error("signRawOperation is not supported");
    },
    broadcast: makeBroadcast(context),
    getSerializedAddressParameters,
    validateAddress,
  };
}

export function createBridges(signerContext: SignerContext<TonSigner>, context: TonContext) {
  // Scan and sync share the jetton caches.
  const getAccountShape = makeGetAccountShape(context);
  return {
    currencyBridge: buildCurrencyBridge(signerContext, getAccountShape),
    accountBridge: buildAccountBridge(signerContext, context, getAccountShape),
  };
}
