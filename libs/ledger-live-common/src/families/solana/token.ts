import type { AccountLike } from "@ledgerhq/types-live";
import type { SolanaTokenAccount } from "./types";

// Encapsulate for LLD et LLM
export * from "@ledgerhq/coin-solana/helpers/token";

export function isTokenAccountFrozen(account: AccountLike): boolean {
  return account.type === "TokenAccount" && (account as SolanaTokenAccount)?.state === "frozen";
}

export function getTokenExtensions(account: AccountLike) {
  return account.type === "TokenAccount" ? (account as SolanaTokenAccount)?.extensions : undefined;
}
