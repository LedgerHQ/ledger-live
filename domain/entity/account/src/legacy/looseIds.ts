import type { LooseBrand } from "@shared/schema-primitives";

/** The ids of `./schema` before they are parsed: a plain string fits, an id of another kind does not. */
export type LooseAccountId = LooseBrand<"AccountId">;
export type LooseTokenAccountId = LooseBrand<"TokenAccountId">;
export type LooseAnyAccountId = LooseAccountId | LooseTokenAccountId;
/** Id of an account in the Wallet API. */
export type LooseWalletApiAccountId = LooseBrand<"WalletApiAccountId">;
