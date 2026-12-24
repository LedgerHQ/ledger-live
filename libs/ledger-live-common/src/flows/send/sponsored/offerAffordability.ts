import BigNumber from "bignumber.js";
import type { Account, AccountLike, TokenAccount } from "@ledgerhq/types-live";
import { getNativeSpendableAfterPending } from "../../../bridge/generic-coin-framework/utils";
import type {
  RentPayment,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import type { Transaction } from "../../../generated/types";
import { amountSent, findFeeTokenAccount, tokenSpendableAfterPending } from "./feeAsset";

/** What a sponsored send lacks: the token its rent is paid in, or the native asset. */
export type SponsoredShortfall = "feeToken" | "native";

/** The options that can't be paid, by option id. */
export type SponsoredShortfalls = Readonly<Record<string, SponsoredShortfall>>;

export const NO_SHORTFALLS: SponsoredShortfalls = {};

/** Null when the balances cover the rent and what both transactions burn, or before a quote. With a
 * rent paid in the native asset, a sent token too short for `amount` isn't reported: the amount has
 * its own error. */
export function getSponsoredShortfall({
  mainAccount,
  account,
  amount,
  feeAsset,
  feeTokenAccount,
  quote,
}: Readonly<{
  mainAccount: Account;
  /** The account the send spends from. */
  account: AccountLike;
  amount: BigNumber;
  feeAsset: SponsoredFeeAsset;
  feeTokenAccount: TokenAccount | null;
  quote: Pick<SponsoredFeeQuote, "value" | "networkFees"> | null;
}>): SponsoredShortfall | null {
  const paidInNative = feeAsset.type === "native";
  if (!paidInNative && !feeTokenAccount) return "feeToken";
  if (!quote) return null;

  if (!paidInNative && feeTokenAccount) {
    const sent = account.id === feeTokenAccount.id ? amount : new BigNumber(0);
    const tokenDue = sent.plus(quote.value.toString());
    if (tokenSpendableAfterPending(feeTokenAccount).lt(tokenDue)) return "feeToken";
  }
  const burned = quote.networkFees.rentPayment + quote.networkFees.transfer;
  const nativeDue = paidInNative ? quote.value + burned : burned;
  return getNativeSpendableAfterPending(mainAccount).lt(nativeDue.toString()) ? "native" : null;
}

/** What paying `rent` now would lack. The token account comes from the rent's own asset: the live
 * offer drops its asset once the option is withdrawn, which would read as unaffordable. */
export function getRentShortfall({
  mainAccount,
  account,
  transaction,
  rent,
  networkFees,
}: Readonly<{
  mainAccount: Account;
  account: AccountLike;
  transaction: Transaction;
  rent: RentPayment;
  networkFees: SponsoredFeeQuote["networkFees"];
}>): SponsoredShortfall | null {
  return getSponsoredShortfall({
    mainAccount,
    account,
    amount: amountSent(account, transaction),
    feeAsset: rent.asset,
    feeTokenAccount: findFeeTokenAccount(mainAccount, rent.asset),
    quote: { value: rent.amount, networkFees },
  });
}
