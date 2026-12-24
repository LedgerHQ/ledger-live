import type { AnyAccountId, NonAccountString, WalletApiAccountId } from "@ledgerhq/types-live";
import { TokenCurrency } from "@domain/entity-currency-token";
import { ScreenName } from "~/const";

export type EarnLiveAppNavigatorParamList = {
  [ScreenName.Earn]: {
    accountId?: NonAccountString;
    ledgerAccountId?: AnyAccountId;
    walletAccountId?: WalletApiAccountId;
    parentAccountId?: WalletApiAccountId;
    action?:
      | "get-funds"
      | "stake"
      | "stake-account"
      | "info-modal"
      | "menu-modal"
      | "go-back"
      | "deposit"
      | "simulate";
    currencyId?: string;
    learnMore?: string;
    message?: string;
    messageTitle?: string;
    platform?: string;
    intent?: "deposit" | "withdraw" | "simulate";
    cryptoAssetId?: TokenCurrency["id"]; // Only for deposit/withdraw flows
    protocolId?: string;
    customDappURL?: string;
    customDappUrl?: string;
  };
};
