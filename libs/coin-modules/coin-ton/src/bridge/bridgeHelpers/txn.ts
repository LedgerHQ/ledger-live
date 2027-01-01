import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  decodeAccountId,
  encodeTokenAccountId,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { Operation, AccountId } from "@ledgerhq/types-live";
import { Address } from "@ton/core";
import BigNumber from "bignumber.js";
import type { TonCoinConfig } from "../../config";
import { failedSendRecipients } from "../../logic/failedSend";
import { forwardFees } from "../../logic/forwardFees";
import { decodeForwardPayload } from "../../logic/forwardPayload";
import type { RejectedJettonTransfer } from "../../logic/traces";
import { TonOperation } from "../../types";
import { addressesAreEqual, isAddressValid } from "../../utils";
import { fetchJettonTransactions, fetchTransactions } from "./api";
import {
  TonAddressBook,
  TonJettonTransfer,
  TonTransaction,
  TonTransactionsList,
} from "./api.types";

export async function getTransactions(
  config: TonCoinConfig,
  addr: string,
  startLt?: string,
): Promise<TonTransactionsList> {
  const txs = await fetchTransactions(config, addr, { startLt });
  if (txs.transactions.length === 0) return txs;
  let tmpTxs: TonTransactionsList;
  let isUncompletedResult = true;

  while (isUncompletedResult) {
    const { lt, hash } = txs.transactions[txs.transactions.length - 1];
    tmpTxs = await fetchTransactions(config, addr, { startLt, endLt: lt });
    // we found the last transaction
    if (tmpTxs.transactions.length === 1) {
      isUncompletedResult = false;
      break;
    }
    // it should always match
    if (hash !== tmpTxs.transactions[0].hash) throw Error("[ton] transaction hash does not match");
    tmpTxs.transactions.shift(); // first element is repeated
    txs.transactions.push(...tmpTxs.transactions);
    txs.address_book = { ...txs.address_book, ...tmpTxs.address_book };
  }
  return txs;
}

export async function getJettonTransfers(
  config: TonCoinConfig,
  addr: string,
  startLt?: string,
): Promise<TonJettonTransfer[]> {
  const txs = await fetchJettonTransactions(config, addr, { startLt });
  if (txs.length === 0) return txs;
  let tmpTxs: TonJettonTransfer[];
  let isUncompletedResult = true;

  while (isUncompletedResult) {
    const { transaction_hash, transaction_lt } = txs[txs.length - 1];
    tmpTxs = await fetchJettonTransactions(config, addr, { startLt, endLt: transaction_lt });
    // we found the last transaction
    if (tmpTxs.length === 1) {
      isUncompletedResult = false;
      break;
    }
    // it should always match
    if (transaction_hash !== tmpTxs[0].transaction_hash)
      throw Error("[ton] transaction hash does not match");
    tmpTxs.shift(); // first element is repeated
    txs.push(...tmpTxs);
  }
  return txs;
}

function getFriendlyAddress(addressBook: TonAddressBook, rawAddr?: string | null): string[] {
  if (!rawAddr) return [];
  if (addressBook[rawAddr]) return [addressBook[rawAddr].user_friendly];
  if (!isAddressValid(rawAddr)) throw new Error("[ton] address is not valid");
  return [Address.parse(rawAddr).toString({ urlSafe: true, bounceable: true })];
}

export function mapTxToOps(
  accountId: AccountId,
  addr: string,
  addressBook: TonAddressBook,
): (tx: TonTransaction) => TonOperation[] {
  return (tx: TonTransaction): TonOperation[] => {
    const ops: TonOperation[] = [];

    const accountAddr = Address.parse(tx.account).toString({ urlSafe: true, bounceable: false });

    if (accountAddr !== addr) throw Error(`[ton] unexpected address ${accountAddr} ${addr}`);

    const isReceiving =
      tx.in_msg &&
      tx.in_msg.source &&
      tx.in_msg.source !== "" &&
      tx.in_msg.value &&
      tx.in_msg.value !== "0" &&
      tx.account === tx.in_msg.destination;

    // A single TON transaction can emit several outgoing messages (e.g. wallet v4/v5
    // batch sends, or a main transfer alongside a small secondary message). Collect
    // every value-bearing message originating from this account and aggregate them
    // into one OUT operation rather than assuming a single output.
    const outMsgsFromAccount = tx.out_msgs.filter(
      msg =>
        msg.source &&
        msg.source !== "" &&
        msg.value &&
        msg.value !== "0" &&
        tx.account === msg.source,
    );

    const isSending = outMsgsFromAccount.length > 0;

    const date = new Date(tx.now * 1000); // now is defined in seconds
    const hash = tx.in_msg?.hash ?? tx.hash; // this is the hash we know in signature time

    const failedSendTo = failedSendRecipients(tx);
    if (failedSendTo) {
      return [
        {
          id: encodeOperationId(accountId, hash, "FEES"),
          hash,
          type: "FEES",
          value: BigNumber(tx.total_fees),
          fee: BigNumber(tx.total_fees),
          blockHeight: tx.mc_block_seqno ?? 1,
          blockHash: null,
          hasFailed: true,
          accountId,
          senders: [accountAddr],
          recipients: failedSendTo,
          date,
          extra: {
            lt: tx.lt,
            explorerHash: tx.hash,
            comment: { isEncrypted: false, text: "" },
          },
        },
      ];
    }

    if (isReceiving) {
      let subOperations: Operation[] | undefined;
      if (tx.total_fees !== "0") {
        // these are small amount of fees payed when receiving
        // we don't want to show them in the charts
        subOperations = [
          {
            id: encodeOperationId(accountId, hash, "NONE"),
            hash,
            type: "NONE",
            value: BigNumber(tx.total_fees),
            fee: BigNumber(0),
            blockHeight: tx.mc_block_seqno ?? 1,
            blockHash: null,
            hasFailed: false,
            accountId,
            senders: [accountAddr],
            recipients: [],
            date,
            extra: {
              lt: tx.lt,
              explorerHash: tx.hash,
              comment: {
                isEncrypted: false,
                text: "",
              },
            },
          },
        ];
      }
      ops.push({
        id: encodeOperationId(accountId, hash, "IN"),
        hash,
        type: "IN",
        value: BigNumber(tx.in_msg?.value ?? 0),
        fee: BigNumber(tx.total_fees),
        blockHeight: tx.mc_block_seqno ?? 1,
        blockHash: null,
        hasFailed: false,
        accountId,
        senders: getFriendlyAddress(addressBook, tx.in_msg?.source),
        recipients: [accountAddr],
        date,
        extra: {
          lt: tx.lt,
          explorerHash: tx.hash,
          comment: {
            isEncrypted: tx.in_msg?.message_content?.decoded?.type === "binary_comment",
            text:
              tx.in_msg?.message_content?.decoded?.type === "text_comment"
                ? tx.in_msg.message_content.decoded.comment
                : "",
          },
        },
        subOperations,
      });
    }

    if (isSending) {
      const outValue = outMsgsFromAccount.reduce(
        (sum, msg) => sum.plus(BigNumber(msg.value ?? 0)),
        BigNumber(0),
      );
      // Dedupe: a batch send may target the same destination in several messages.
      const recipients = [
        ...new Set(
          outMsgsFromAccount.flatMap(msg => getFriendlyAddress(addressBook, msg.destination)),
        ),
      ];
      // The aggregated op sums every out message, but its hash and comment represent
      // the first (primary) out message of the batch.
      const [firstOutMsg] = outMsgsFromAccount;
      ops.push({
        id: encodeOperationId(accountId, hash, "OUT"),
        hash: firstOutMsg.hash,
        type: "OUT",
        value: outValue,
        fee: BigNumber(tx.total_fees).plus(forwardFees(tx).toString()),
        blockHeight: tx.mc_block_seqno ?? 1,
        blockHash: null,
        hasFailed: false,
        accountId,
        senders: [accountAddr],
        recipients,
        date,
        extra: {
          lt: tx.lt,
          explorerHash: tx.hash,
          comment: {
            isEncrypted: firstOutMsg.message_content?.decoded?.type === "binary_comment",
            text:
              firstOutMsg.message_content?.decoded?.type === "text_comment"
                ? firstOutMsg.message_content.decoded.comment
                : "",
          },
        },
      });
    }

    return ops;
  };
}

export type JettonDeliveryFailed = (transferTxHash: string) => boolean;

function findJetton(master: string, accountId: AccountId): Promise<TokenCurrency | undefined> {
  const masterAddr = Address.parse(master).toString({ urlSafe: true, bounceable: true });
  return getCryptoAssetsStore().findTokenByAddressInCurrency(
    masterAddr.toLowerCase(),
    decodeAccountId(accountId).currencyId,
  );
}

/** A rejected delivery fails the send, which keeps its amount, and leaves no receipt. */
export function mapJettonTxToOps(
  accountId: AccountId,
  addr: string,
  addressBook: TonAddressBook,
  jettonTxMessageHashesMap?: Map<string, string>,
  deliveryFailed: JettonDeliveryFailed = () => false,
): (tx: TonJettonTransfer) => Promise<TonOperation[]> {
  return async (tx: TonJettonTransfer): Promise<TonOperation[]> => {
    const accountAddr = Address.parse(addr).toString({ urlSafe: true, bounceable: false });
    if (accountAddr !== addr) throw Error(`[ton] unexpected address ${accountAddr} ${addr}`);

    const tokenCurrency = await findJetton(tx.jetton_master, accountId);
    if (!tokenCurrency) return [];
    const tokenAccountId = encodeTokenAccountId(accountId, tokenCurrency);

    const ops: TonOperation[] = [];
    const isReceiving = addressesAreEqual(
      accountAddr,
      Address.parse(tx.destination).toString({ urlSafe: true, bounceable: false }),
    );
    const isSending = addressesAreEqual(
      accountAddr,
      Address.parse(tx.source).toString({ urlSafe: true, bounceable: false }),
    );
    if (!isSending && !isReceiving) throw Error("[ton] unexpected addresses");

    const date = new Date(tx.transaction_now * 1000); // now is defined in seconds
    const hash = tx.transaction_hash;

    if (isReceiving && !deliveryFailed(hash)) {
      ops.push({
        id: encodeOperationId(tokenAccountId, hash, "IN"),
        hash,
        type: "IN",
        value: BigNumber(tx.amount),
        fee: BigNumber(0),
        blockHeight: 1, // we don't have block info
        blockHash: null,
        hasFailed: false,
        accountId: tokenAccountId,
        senders: getFriendlyAddress(addressBook, tx.source),
        recipients: [accountAddr],
        date,
        extra: {
          lt: tx.transaction_lt,
          explorerHash: hash,
          comment: {
            isEncrypted: false,
            text: tx.forward_payload ? decodeForwardPayload(tx.forward_payload) : "",
          },
        },
      });
    }

    if (isSending) {
      const hash_message = jettonTxMessageHashesMap
        ? (jettonTxMessageHashesMap.get(hash) ?? hash)
        : hash;

      ops.push({
        id: encodeOperationId(tokenAccountId, hash_message, "OUT"),
        hash,
        type: "OUT",
        value: BigNumber(tx.amount),
        fee: BigNumber(0),
        blockHeight: 1, // we don't have block info
        blockHash: null,
        hasFailed: deliveryFailed(hash),
        accountId: tokenAccountId,
        senders: [accountAddr],
        recipients: getFriendlyAddress(addressBook, tx.destination),
        date,
        extra: {
          lt: tx.transaction_lt,
          explorerHash: hash,
          comment: {
            isEncrypted: false,
            text: tx.forward_payload ? decodeForwardPayload(tx.forward_payload) : "",
          },
        },
      });
    }
    return ops;
  };
}

export type RejectedJettonSend = {
  tx: TonTransaction;
  master: string;
  transfer: RejectedJettonTransfer;
};

/** A send the owner's jetton wallet rejected, under the id and date of the send it signed. */
export function mapRejectedJettonSendToOps(
  accountId: AccountId,
  addr: string,
  addressBook: TonAddressBook,
): (send: RejectedJettonSend) => Promise<TonOperation[]> {
  return async ({ tx, master, transfer }: RejectedJettonSend) => {
    const tokenCurrency = await findJetton(master, accountId);
    if (!tokenCurrency) return [];
    const tokenAccountId = encodeTokenAccountId(accountId, tokenCurrency);
    const { rejection } = transfer;

    return [
      {
        id: encodeOperationId(tokenAccountId, tx.in_msg?.hash ?? tx.hash, "OUT"),
        hash: rejection.hash,
        type: "OUT",
        value: BigNumber(transfer.amount.toString()),
        fee: BigNumber(0),
        blockHeight: 1,
        blockHash: null,
        hasFailed: true,
        accountId: tokenAccountId,
        senders: [addr],
        recipients: getFriendlyAddress(addressBook, transfer.destination),
        date: new Date(tx.now * 1000),
        extra: {
          lt: rejection.lt,
          explorerHash: rejection.hash,
          comment: { isEncrypted: false, text: transfer.comment },
        },
      },
    ];
  };
}
