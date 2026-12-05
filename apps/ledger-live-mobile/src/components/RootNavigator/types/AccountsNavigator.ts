import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { AccountLike } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";
import { CryptoVariant } from "LLM/features/Crypto/screens/CryptoScreen/types";

export type AccountsNavigatorParamList = {
  [ScreenName.Account]: {
    account?: AccountLike;
    accountId?: string;
    parentId?: string;
    currencyId?: string;
    currencyType?: "CryptoCurrency" | "TokenCurrency";
  };
  [ScreenName.Assets]: undefined;
  [ScreenName.Asset]: {
    currency?: CryptoOrTokenCurrency;
    currencyId?: string;
  };
  [ScreenName.CryptoAddresses]: {
    sourceScreenName: ScreenName;
    accountIds?: string[];
    hideAddAccount?: boolean;
  };
  [ScreenName.Crypto]: {
    sourceScreenName: ScreenName;
    variant?: CryptoVariant;
  };
};
