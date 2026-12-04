import type { AccountUUID } from "@domain/entity-account";
import type { AmountStr } from "@domain/entity-account-balance";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";

/** What a host formats an amount as while it cannot yet. */
export const EMPTY_FIGURE = "–";

export type CoinUINavigationIntent =
  | { type: "earn"; accountUUID: AccountUUID; source?: string }
  | { type: "earnProvider"; accountUUID: AccountUUID; yieldId: string; pendingAction?: string }
  | { type: "receive"; accountUUID: AccountUUID; tokenId?: CryptoOrTokenCurrencyId }
  | { type: "send"; accountUUID: AccountUUID; tokenId?: CryptoOrTokenCurrencyId };

/** What only the app can do, provided once by `createCoinUIMiddleware`. */
export type CoinUIHost = {
  /** Formats an amount (smallest unit, integer string) of the asset in the user's unit and locale, `EMPTY_FIGURE` while its unit is unknown. */
  useFormatAmount(): (
    assetId: CryptoOrTokenCurrencyId,
    amount: AmountStr,
    options?: { discreet?: boolean; showCode?: boolean },
  ) => string;
  useDiscreetMode(): boolean;
  /** The wording of the earn action in the user's region (Earn, Yield). */
  useEarnLabel(): string;
  /** Address explorer URL of the account's network, if any. */
  useAddressExplorerUrl(accountUUID: AccountUUID): (address: string) => string | undefined;
  /** Whether earning is offered for the account. */
  useCanEarn(accountUUID: AccountUUID): boolean;
  useNavigate(): (intent: CoinUINavigationIntent) => void;
};
