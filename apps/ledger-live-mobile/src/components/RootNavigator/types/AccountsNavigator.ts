import { AccountLike, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";
import { CryptoVariant } from "LLM/features/Crypto/screens/CryptoScreen/types";

export type AccountsNavigatorParamList = {
  [ScreenName.Account]: {
    account?: AccountLike;
    accountId?: AnyAccountId;
    parentId?: AccountId;
    currencyId?: string;
    currencyType?: "CryptoCurrency" | "TokenCurrency";
  };
  [ScreenName.Assets]: undefined;
  [ScreenName.CryptoAddresses]: {
    sourceScreenName: ScreenName;
    accountIds?: AnyAccountId[];
    hideAddAccount?: boolean;
  };
  [ScreenName.Crypto]: {
    sourceScreenName: ScreenName;
    variant?: CryptoVariant;
  };
};
