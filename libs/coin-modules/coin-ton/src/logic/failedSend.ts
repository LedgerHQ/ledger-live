import { Cell, loadMessageRelaxed } from "@ton/core";
import groupBy from "lodash/groupBy";
import type { TonTransaction } from "../network/types";

// signature, subwallet_id, valid_until, seqno: https://github.com/ton-blockchain/wallet-contract/blob/main/func/wallet-v4-code.fc
const SIGNED_HEADER_BITS = 512 + 32 + 32 + 32;
const OP_BITS = 8;
const SIMPLE_SEND = 0;
const SEND_MODE_BITS = 8;

/**
 * The recipients of a wallet v4 simple send the wallet accepted but sent nothing of: its action
 * phase failed (the transaction aborts) or skipped every message (send mode +2 skips a message it
 * cannot pay for, without aborting). Each recipient is bounceable as the signed message flagged
 * it. `undefined` for any other transaction.
 */
export function failedSendRecipients(tx: TonTransaction): string[] | undefined {
  const signedBody = tx.in_msg && !tx.in_msg.source ? tx.in_msg.message_content?.body : undefined;
  const nothingSent = tx.out_msgs.length === 0;
  const actionsFailed = tx.description.aborted || (tx.description.action?.skipped_actions ?? 0) > 0;
  if (!signedBody || !nothingSent || !actionsFailed) return undefined;
  return simpleSendRecipients(signedBody);
}

/**
 * Merges the failed attempts of each signed message into the newest, charged the fees of all, as
 * they share one operation: an aborted action leaves the seqno unused, so validators may run the
 * same message again.
 */
export function mergeFailedAttempts(transactions: TonTransaction[]): TonTransaction[] {
  const failedAttempts = transactions.filter(tx => failedSendRecipients(tx));
  const merged = new Map<TonTransaction, TonTransaction>();
  for (const attempts of Object.values(groupBy(failedAttempts, signedMessageHash))) {
    const newest = attempts.reduce((kept, tx) => (BigInt(tx.lt) > BigInt(kept.lt) ? tx : kept));
    const fees = attempts.reduce((sum, tx) => sum + BigInt(tx.total_fees), 0n);
    merged.set(newest, { ...newest, total_fees: fees.toString() });
  }
  const superseded = new Set(failedAttempts.filter(tx => !merged.has(tx)));
  return transactions.filter(tx => !superseded.has(tx)).map(tx => merged.get(tx) ?? tx);
}

const signedMessageHash = (tx: TonTransaction): string => tx.in_msg?.hash ?? tx.hash;

function simpleSendRecipients(signedBody: string): string[] | undefined {
  try {
    const slice = Cell.fromBase64(signedBody).beginParse();
    slice.skip(SIGNED_HEADER_BITS);
    if (slice.loadUint(OP_BITS) !== SIMPLE_SEND) return undefined;
    const recipients: string[] = [];
    while (slice.remainingRefs > 0) {
      slice.skip(SEND_MODE_BITS);
      const message = loadMessageRelaxed(slice.loadRef().beginParse());
      if (message.info.type === "internal") {
        const { dest, bounce } = message.info;
        recipients.push(dest.toString({ urlSafe: true, bounceable: bounce }));
      }
    }
    return recipients.length > 0 ? recipients : undefined;
  } catch {
    return undefined;
  }
}
