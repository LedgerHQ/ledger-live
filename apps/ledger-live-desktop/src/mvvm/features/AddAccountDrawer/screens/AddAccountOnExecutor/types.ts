import type { Account } from "@ledgerhq/types-live";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";

export type AddAccountOnExecutorProps = {
  readonly currency: CryptoCurrency;
  readonly isToken: boolean;
  readonly inline: boolean;
  readonly onComplete: (accounts: Account[]) => void;
  readonly onAlreadyEmpty: (account?: Account) => void;
  readonly onError?: (error: Error) => void;
};
