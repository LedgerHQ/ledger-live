import type { AnyAccountId } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { ScreenName } from "~/const";

// The limit is a base-units string: route params must stay serializable, a BigNumber is not
type BalanceLimit = Readonly<{ limit: string }>;

export type XrpAddTokenFlowParamList = {
  [ScreenName.XrpAddTokenReview]: {
    accountId: AnyAccountId;
    token: TokenCurrency;
    balanceLimit?: BalanceLimit;
  };
  [ScreenName.XrpAddTokenBalanceLimit]: {
    accountId: AnyAccountId;
    token: TokenCurrency;
    balanceLimit: BalanceLimit;
  };
  [ScreenName.XrpAddTokenConfirmation]: {
    accountId: AnyAccountId;
  };
};
