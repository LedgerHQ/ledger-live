import type { $brand } from "zod";

/**
 * A string that accepts any unbranded string and rejects a string of another brand.
 * It shares the key of the Zod brands, so it also checks the ids of the `domain/` schemas.
 */
export type LooseBrand<Name extends string> = string & {
  readonly [$brand]?: { [N in Name]: true };
};

/** Id of a main account. */
export type AccountId = LooseBrand<"AccountId">;
/** Id of a token account: `<parentAccountId>+<encodedTokenId>`. */
export type TokenAccountId = LooseBrand<"TokenAccountId">;
/** Id of an `AccountLike`. */
export type AnyAccountId = AccountId | TokenAccountId;
/** Id of an operation, built from the id of its account. */
export type OperationId = LooseBrand<"OperationId">;
/** Extended public key, or the address for the currencies that have none. */
export type Xpub = LooseBrand<"Xpub"> | LooseBrand<"AccountKey">;
/** Id of a token currency. */
export type TokenCurrencyId = LooseBrand<"TokenCurrencyId">;
/** Id of a currency that may be a token. */
export type CryptoOrTokenCurrencyId = LooseBrand<"CryptoCurrencyId"> | TokenCurrencyId;
/** Id of an account in the Wallet API. */
export type WalletApiAccountId = LooseBrand<"WalletApiAccountId">;

type AccountBrandName = "AccountId" | "TokenAccountId" | "OperationId" | "Xpub" | "AccountKey";

/** A string of any brand but the account ones. */
export type NonAccountString = string & {
  readonly [$brand]?: { readonly [Name in AccountBrandName]?: never } & {
    readonly [name: string]: true | undefined;
  };
};
