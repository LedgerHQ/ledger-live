import {
  findSubAccountById,
  isTokenAccount,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { Account, AccountBridge, DeviceId, SignOperationEvent } from "@ledgerhq/types-live";
import { Address, beginCell, external, fromNano, storeMessage } from "@ton/core";
import { WalletContractV4 } from "@ton/ton";
import BigNumber from "bignumber.js";
import { Observable } from "rxjs";
import { fetchAccountInfo } from "./bridge/bridgeHelpers/api";
import type { TonContext } from "./config";
import { TonNotEnoughBalanceInParentAccount } from "./errors";
import type { TonSigner } from "./signer";
import type { TonAccount, TonCell, TonOperation, Transaction } from "./types";
import { buildTonTransaction, getLedgerTonPath } from "./utils";

const packTransaction = (account: Account, needsInit: boolean, signature: TonCell): string => {
  const { address } = Address.parseFriendly(account.freshAddress);
  let init: { code: TonCell; data: TonCell } | null = null;
  if (needsInit) {
    if (account.xpub?.length !== 64) throw Error("[ton] xpub can't be found");
    const wallet = WalletContractV4.create({
      workchain: 0,
      publicKey: Buffer.from(account.xpub, "hex"),
    });
    init = wallet.init;
  }
  const ext = external({ to: address, init, body: signature });
  return beginCell().store(storeMessage(ext)).endCell().toBoc().toString("base64");
};

/**
 * Sign Transaction with Ledger hardware
 */
export const buildSignOperation =
  (
    signerContext: SignerContext<TonSigner>,
    context: TonContext,
  ): AccountBridge<Transaction, TonAccount>["signOperation"] =>
  ({
    account,
    transaction,
    deviceId,
  }: {
    account: TonAccount;
    transaction: Transaction;
    deviceId: DeviceId;
  }): Observable<SignOperationEvent> =>
    new Observable(o => {
      let cancelled = false;
      async function main() {
        const address = account.freshAddress;
        const config = await context.config(account.currency.id);
        const accountInfo = await fetchAccountInfo(config, address);

        const tonTx = buildTonTransaction(config, transaction, accountInfo.seqno, account);
        // The attachment is read at sign time and may exceed the one the status check validated.
        const isJettonTransfer = tonTx.payload?.type === "jetton-transfer";
        if (isJettonTransfer && BigInt(accountInfo.balance) < tonTx.amount) {
          throw new TonNotEnoughBalanceInParentAccount("", { amount: fromNano(tonTx.amount) });
        }

        const ledgerPath = getLedgerTonPath(account.freshAddressPath);

        o.next({ type: "device-signature-requested" });
        const sig = await signerContext(deviceId, signer =>
          signer.signTransaction(ledgerPath, tonTx),
        );

        if (cancelled) return;

        o.next({ type: "device-signature-granted" });

        if (!sig) {
          throw new Error("No signature");
        }

        const signature = packTransaction(account, accountInfo.status === "uninit", sig);

        const operation = buildOptimisticOperation(account, transaction, tonTx.amount);

        o.next({
          type: "signed",
          signedOperation: {
            operation,
            signature,
          },
        });
      }

      main().then(
        () => o.complete(),
        e => o.error(e),
      );

      return () => {
        cancelled = true;
      };
    });

export const buildOptimisticOperation = (
  account: TonAccount,
  transaction: Transaction,
  jettonAttachment: bigint,
): TonOperation => {
  const { recipient, amount, fees, comment, useAllAmount, subAccountId } = transaction;
  const { id: accountId } = account;

  const subAccount = findSubAccountById(account, subAccountId ?? "");
  const tokenTransfer = Boolean(subAccount && isTokenAccount(subAccount));
  const fee = tokenTransfer ? BigNumber(jettonAttachment.toString()) : fees;
  const value = tokenTransfer ? fee : amount.plus(fees);

  const op: TonOperation = {
    id: "",
    hash: "",
    type: "OUT",
    senders: [account.freshAddress],
    recipients: [recipient],
    accountId,
    value,
    fee,
    blockHash: null,
    blockHeight: null,
    date: new Date(),
    extra: {
      // we don't know yet, will be patched in final operation
      lt: "",
      explorerHash: "",
      comment,
    },
  };
  if (tokenTransfer && subAccount) {
    op.subOperations = [
      {
        id: "",
        hash: "",
        type: "OUT",
        value: useAllAmount ? subAccount.balance : amount,
        fee,
        blockHash: null,
        blockHeight: null,
        senders: [account.freshAddress],
        recipients: [recipient],
        accountId: subAccount.id,
        date: new Date(),
        extra: {
          lt: "",
          explorerHash: "",
          comment,
        },
        contract: subAccount.token.contractAddress,
      },
    ];
  }

  return op;
};

export default buildSignOperation;
