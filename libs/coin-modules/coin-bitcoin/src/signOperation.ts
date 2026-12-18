import BigNumber from "bignumber.js";
import type { Account, AccountBridge, Operation } from "@ledgerhq/types-live";
import type { Observer } from "rxjs";
import type { Transaction } from "./types";
import { getNetworkParameters } from "./networks";
import { buildOptimisticOperation } from "./buildOptimisticOperation";
import { buildTransaction } from "./buildTransaction";
import { getFeesFromBuiltTransaction } from "./getFeesForTransaction";
import { signAccountTx } from "./buildAndSign";
import { getWalletAccount } from "./getWalletAccount";
import { perCoinLogic } from "./logic";
import type { AddressFormat, SignerContext } from "./signer";
import { getFormatFromPath } from "./hw-getAddress";
import { fromAsyncOperation } from "./observable";
import type { BitcoinContext } from "./config";
import { resolveAccountConfig } from "./explorer";

type SignOperationObserverEvent =
  | { type: "device-signature-granted" }
  | { type: "device-signature-requested" }
  | { type: "device-streaming"; progress: number; index: number; total: number }
  | { type: "signed"; signedOperation: { operation: Operation; signature: string } };

export const isSegwitFormat = (format: AddressFormat): boolean =>
  format === "p2sh" || format === "bech32" || format === "bech32m";

export function buildAdditionals(
  currencyId: string,
  addressFormat: AddressFormat,
  transaction: Transaction,
): string[] {
  const perCoin = perCoinLogic[currencyId];
  let additionals: string[] = [currencyId];

  if (addressFormat === "bech32") {
    additionals.push("bech32");
  }

  if (addressFormat === "bech32m") {
    additionals.push("bech32m");
  }

  if (perCoin?.getAdditionals) {
    additionals = additionals.concat(
      perCoin.getAdditionals({
        transaction,
      }),
    );
  }

  return additionals;
}

async function executeSignOperation(
  o: Observer<SignOperationObserverEvent>,
  account: Account,
  deviceId: string,
  transaction: Transaction,
  signerContext: SignerContext,
  context: BitcoinContext,
): Promise<void> {
  const { currency } = account;
  const config = await resolveAccountConfig(context, account);
  const walletAccount = getWalletAccount(account);

  context.logger("hw", `signTransaction ${currency.id} for account ${account.id}`);
  const txInfo = await buildTransaction(config, context.logger, account, transaction, {
    freshDescendants: true,
  });

  const res = getFeesFromBuiltTransaction(account, transaction, txInfo);

  const senders = res.txInputs.reduce((acc, i) => {
    if (i.address) acc.add(i.address);
    return acc;
  }, new Set<string>());

  const recipients = res.txOutputs.reduce<string[]>((acc, o) => {
    if (!o.isChange && o.address) acc.push(o.address);
    return acc;
  }, []);

  const fee = res.fees;

  let lockTime: number | undefined;

  // (legacy) Set lockTime for Komodo to enable reward claiming on UTXOs created by
  // Ledger Live. We should only set this if the currency is Komodo and
  // lockTime isn't already defined.
  if (currency.id === "komodo" && lockTime === undefined) {
    const unixtime = Math.floor(Date.now() / 1000);
    lockTime = unixtime - 777;
  }

  const networkParams = getNetworkParameters(currency.id);
  const sigHashType = networkParams.sigHash;
  if (isNaN(sigHashType)) {
    throw new Error("sigHashType should not be NaN");
  }

  const addressFormat = getFormatFromPath(walletAccount.params.path) ?? "legacy";
  const segwit = isSegwitFormat(addressFormat);
  const additionals = buildAdditionals(currency.id, addressFormat, transaction);

  const perCoin = perCoinLogic[currency.id];
  const expiryHeight = perCoin?.hasExpiryHeight ? Buffer.from([0x00, 0x00, 0x00, 0x00]) : undefined;

  const hasExtraData = perCoin?.hasExtraData || false;
  const inputRefs = txInfo.inputs.flatMap(i =>
    i.output_hash !== undefined && i.address !== undefined
      ? [{ hash: i.output_hash, outputIndex: i.output_index, address: i.address }]
      : [],
  );
  const inputs = inputRefs.map(r => `${r.hash}-${r.outputIndex}`);

  const signature: string = await signerContext(deviceId, currency, signer =>
    signAccountTx(context.logger, {
      btc: signer,
      fromAccount: walletAccount,
      txInfo,
      lockTime,
      sigHashType,
      segwit,
      additionals,
      expiryHeight,
      hasExtraData,
      onDeviceSignatureGranted: () =>
        o.next({
          type: "device-signature-granted",
        }),
      onDeviceSignatureRequested: () =>
        o.next({
          type: "device-signature-requested",
        }),
      onDeviceStreaming: ({ progress, index, total }) =>
        o.next({
          type: "device-streaming",
          progress,
          index,
          total,
        }),
    }),
  );

  const operation = buildOptimisticOperation({
    accountId: account.id,
    fee,
    value: new BigNumber(transaction.amount).plus(fee),
    senders: Array.from(senders),
    recipients,
    extra: { inputs, inputRefs },
  });

  o.next({
    type: "signed",
    signedOperation: {
      operation,
      signature,
    },
  });
}

export const buildSignOperation =
  (
    signerContext: SignerContext,
    context: BitcoinContext,
  ): AccountBridge<Transaction>["signOperation"] =>
  ({ account, deviceId, transaction }) =>
    fromAsyncOperation(o =>
      executeSignOperation(o, account, deviceId, transaction, signerContext, context),
    );

export default buildSignOperation;
