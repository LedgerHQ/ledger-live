import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { Account, AnyAccountId } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";

export type AccountSettingsNavigatorParamList = {
  [ScreenName.AccountSettingsMain]: {
    accountId: AnyAccountId;
    hasOtherAccountsForThisCrypto?: boolean;
  };
  [ScreenName.EditAccountName]:
    | {
        account?: Account;
        accountId?: AnyAccountId;
        accountName?: string;
        onAccountNameChange?: (name: string, changedAccount: Account) => void;
        draftName?: string;
        onDraftNameChange?: (name: string) => void;
      }
    | undefined;
  [ScreenName.AdvancedLogs]?: {
    accountId: AnyAccountId;
  };
  [ScreenName.CurrencySettings]: {
    currencyId: string;
    headerTitle?: string;
  };
  [ScreenName.EditCurrencyUnits]: {
    currency: CryptoCurrency;
  };

  [NavigatorName.AccountSettings]: {
    screen: string;
    params: {
      account?: Account;
      onAccountNameChange?: (name: string, changedAccount: Account) => void;
    };
  };
};
