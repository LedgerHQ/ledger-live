import type { AccountId, AnyAccountId, WalletApiAccountId } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";

type CommonParams = {
  goToURL?: string;
  lastScreen?: string;
  name?: string;
  path?: string;
  platform?: string;
  referrer?: string;
};

type ExchangeParams = CommonParams & {
  account?: AnyAccountId | WalletApiAccountId;
  currency?: string; // Used for the deeplink only
  defaultAccountId?: AnyAccountId;
  defaultCurrencyId?: string;
  defaultTicker?: string;
  mode?: "offRamp" | "onRamp";
  returnToPreviousScreenOnClose?: boolean;
  goBackOnAccountRequestCancel?: boolean;
};

export type PtxNavigatorParamList = {
  [ScreenName.ExchangeBuy]?: ExchangeParams & {
    parentId?: AccountId;
  };
  [ScreenName.ExchangeSell]?: ExchangeParams;
  [ScreenName.Card]?: CommonParams;
  [NavigatorName.CardTab]?: CommonParams;
};
