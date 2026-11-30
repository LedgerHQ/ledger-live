import type BigNumber from "bignumber.js";
import { InvalidAddress, RecipientRequired } from "@ledgerhq/ledger-wallet-framework/errors";
import { ZCASH_MEMO_MAX_BYTES } from "../constants";
import {
  ZcashMemoTooLong,
  ZcashSaplingRecipientNotSupported,
  ZcashShieldedKeyMissing,
} from "../types/errors";
import { classifyZcashRecipient } from "./address";
import { TRANSPARENT_OUTPUT_DUST_THRESHOLD } from "./coinSelection";
import { zcashNetworkOf } from "./network";
import { isValidZcashAddress } from "./validateAddress";

const encoder = new TextEncoder();

export function computeMemoError(memo: string | undefined): Error | null {
  return memo !== undefined && encoder.encode(memo).length > ZCASH_MEMO_MAX_BYTES
    ? new ZcashMemoTooLong(ZCASH_MEMO_MAX_BYTES)
    : null;
}

/**
 * `shieldedKeyAvailable` gates the shielded recipient classes. Paying an Orchard
 * receiver builds a transaction with a shielded bundle, which the builder can
 * only assemble from the account's UFVK -- so without one the address is not a
 * recipient this account can pay, and saying so here keeps the send flow from
 * accepting it and failing at the device step instead.
 */
export const computeRecipientError = (
  recipient: string,
  currencyName: string,
  shieldedKeyAvailable: boolean,
  currencyId: string = "zcash",
): Error | undefined => {
  if (!recipient) return new RecipientRequired("");
  const cls = classifyZcashRecipient(recipient, zcashNetworkOf(currencyId));
  if ("error" in cls) {
    return cls.error === "sapling-unsupported"
      ? new ZcashSaplingRecipientNotSupported()
      : new InvalidAddress("", { currencyName });
  }
  // The classifier reads a transparent address's prefix and length only; the
  // Base58Check checksum is what rejects a mistyped one.
  if (recipient.startsWith("t") && !isValidZcashAddress(recipient, currencyId)) {
    return new InvalidAddress("", { currencyName });
  }
  if (cls.recipientType === "private" && !shieldedKeyAvailable) {
    return new ZcashShieldedKeyMissing();
  }
  return undefined;
};

/** True when `amount` (zatoshis) is below the dust floor for a transparent
 * output. A non-positive amount isn't "dust" -- that's caught separately. */
export const isTransparentOutputDust = (amount: BigNumber): boolean =>
  amount.gt(0) && amount.lt(TRANSPARENT_OUTPUT_DUST_THRESHOLD);
