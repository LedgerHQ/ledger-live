import type { AccountUUID } from "@domain/entity-account";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";

/** What a coin UI slot is given instead of the legacy Account. */
export type CoinUIAccountProps = {
  accountUUID: AccountUUID;
  /** The token the screen shows; absent on the account's native asset. */
  tokenId?: CryptoOrTokenCurrencyId;
};
