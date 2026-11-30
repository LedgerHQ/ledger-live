import type { AccountUUID } from "@domain/entity-account";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";

export type AccountDetailTarget = Readonly<{
  accountUUID: AccountUUID;
  currency: CryptoCurrency;
}>;

type AccountDetailRedirecting = Readonly<{ mode: "redirecting" }>;

export type AccountDetailReady = Readonly<{
  mode: "ready";
  target: AccountDetailTarget;
}>;

export type AccountDetailViewModel = AccountDetailRedirecting | AccountDetailReady;
