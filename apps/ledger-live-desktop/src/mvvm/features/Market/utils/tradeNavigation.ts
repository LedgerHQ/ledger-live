import { isTokenAccount } from "@ledgerhq/live-common/account/index";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AccountLike, Account, AnyAccountId } from "@ledgerhq/types-live";

export type TradeNavigationMode = "buy" | "sell";

export interface TradeNavigationState<M extends TradeNavigationMode = TradeNavigationMode> {
  currency: string;
  account?: AnyAccountId;
  mode: M;
  returnTo?: string;
}

export type BuyNavigationState = TradeNavigationState<"buy">;
export type SellNavigationState = TradeNavigationState<"sell">;

export interface BuyNavigationOnRampState {
  mode: "onRamp";
  defaultTicker?: string;
  returnTo?: string;
}

export interface SellNavigationOffRampState {
  mode: "offRamp";
  defaultTicker?: string;
  returnTo?: string;
}

export interface BuildTradeStateParams {
  ledgerCurrency: CryptoOrTokenCurrency;
  account?: AccountLike;
  parentAccount?: Account;
  returnTo?: string;
}

export function buildTradeNavigationState<M extends TradeNavigationMode>(
  mode: M,
  { ledgerCurrency, account, parentAccount, returnTo }: BuildTradeStateParams,
): TradeNavigationState<M> {
  const state: TradeNavigationState<M> = {
    currency: ledgerCurrency.id,
    mode,
    returnTo,
  };

  if (account) {
    state.account = isTokenAccount(account) ? (parentAccount?.id ?? account.parentId) : account.id;
  }

  return state;
}

export function buildBuyNavigationState(params: BuildTradeStateParams): BuyNavigationState {
  return buildTradeNavigationState("buy", params);
}

export function buildSellNavigationState(params: BuildTradeStateParams): SellNavigationState {
  return buildTradeNavigationState("sell", params);
}
