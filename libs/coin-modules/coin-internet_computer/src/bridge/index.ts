import getAddressWrapper from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import {
  getSerializedAddressParameters,
  makeAccountBridgeReceive,
  makeScanAccounts,
  makeSync,
  updateTransaction,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import type { IcpContext } from "../config";
import { ICP_DUMMY_ADDRESS } from "../constants";
import resolver from "../signer";
import type {
  ICPAccount,
  ICPAccountRaw,
  InternetComputerOperation,
  Transaction,
  TransactionStatus,
  ICPSigner,
} from "../types";
import { buildGetAccountShape, postSync } from "./bridgeHelpers/account";
import { buildBroadcast } from "./broadcast";
import { createTransaction } from "./createTransaction";
import { buildEstimateMaxSpendable } from "./estimateMaxSpendable";
import { buildGetTransactionStatus } from "./getTransactionStatus";
import { buildPrepareTransaction } from "./prepareTransaction";
import {
  assignFromAccountRaw,
  assignToAccountRaw,
  fromOperationExtraRaw,
  toOperationExtraRaw,
} from "./serialization";
import { buildSignOperation } from "./signOperation";
import { validateAddress } from "./validateAddress";

function buildCurrencyBridge(
  signerContext: SignerContext<ICPSigner>,
  context: IcpContext,
): CurrencyBridge {
  const getAddress = resolver(signerContext);

  const scanAccounts = makeScanAccounts({
    getAccountShape: buildGetAccountShape(context),
    getAddressFn: getAddressWrapper(getAddress),
  });

  return {
    scanAccounts,
  };
}

function buildAccountBridge(
  signerContext: SignerContext<ICPSigner>,
  context: IcpContext,
): AccountBridge<
  Transaction,
  ICPAccount,
  TransactionStatus,
  InternetComputerOperation,
  ICPAccountRaw
> {
  const getAddress = resolver(signerContext);

  const receive = makeAccountBridgeReceive(getAddressWrapper(getAddress));
  const signOperation = buildSignOperation(signerContext, context);
  const sync = makeSync({ getAccountShape: buildGetAccountShape(context), postSync });

  return {
    estimateMaxSpendable: buildEstimateMaxSpendable(context),
    createTransaction,
    updateTransaction,
    getTransactionStatus: buildGetTransactionStatus(context),
    getEstimationRecipient: () => ICP_DUMMY_ADDRESS,
    prepareTransaction: buildPrepareTransaction(context),
    sync,
    receive,
    signOperation,
    signRawOperation: () => {
      throw new Error("signRawOperation is not supported");
    },
    broadcast: buildBroadcast(context),
    getSerializedAddressParameters,
    validateAddress,
    assignToAccountRaw,
    assignFromAccountRaw,
    toOperationExtraRaw,
    fromOperationExtraRaw,
  };
}

// The context is held per bridge pair, not in a module-level singleton, so two pairs built
// against different gateways do not leak into each other.
export function createBridges(signerContext: SignerContext<ICPSigner>, context: IcpContext) {
  return {
    currencyBridge: buildCurrencyBridge(signerContext, context),
    accountBridge: buildAccountBridge(signerContext, context),
  };
}
