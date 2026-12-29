import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Device } from "@ledgerhq/types-devices";
import { Account, AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type AddAccountsNavigatorParamList = {
  [ScreenName.AddAccountsSelectDevice]: {
    currency?: CryptoOrTokenCurrency;
    inline?: boolean;
    returnToSwap?: boolean;
    analyticsPropertyFlow?: string;
    onSuccess?: (res: { scannedAccounts: Account[]; selected: Account[] }) => void;
  };
  [ScreenName.AddAccountsAccounts]: {
    currency: CryptoOrTokenCurrency;
    device: Device;
    inline?: boolean;
    returnToSwap?: boolean;
    onSuccess?: (res: { scannedAccounts: Account[]; selected: Account[] }) => void;
  };
  [ScreenName.AddAccountsSuccess]?: {
    currency: CryptoOrTokenCurrency;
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
  [ScreenName.AddAccountsTokenCurrencyDisclaimer]: {
    token: TokenCurrency;
    analyticsPropertyFlow?: string;
  };
};
