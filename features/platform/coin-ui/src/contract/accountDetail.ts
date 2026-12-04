import type { ComponentType } from "react";
import type { CoinUIAccountProps } from "./account";

export type CoinUIAccountDetail = {
  BalanceSummary?: ComponentType<CoinUIAccountProps & { discreetMode: boolean }>;
  BalanceHeader?: ComponentType<CoinUIAccountProps>;
  SubHeader?: ComponentType<CoinUIAccountProps>;
  EarnBanner?: ComponentType<CoinUIAccountProps>;
  Delegations?: ComponentType<CoinUIAccountProps>;
  PendingTransferProposals?: ComponentType<CoinUIAccountProps>;
  tokenList?: {
    hasSpecificTokenWording: boolean;
    /** `onPress` is the page's add token action. */
    AddTokenButton?: ComponentType<CoinUIAccountProps & { onPress: () => void }>;
  };
};
