import { ScreenName } from "~/const";
import type { Account } from "@ledgerhq/types-live";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AddAccountFlowKind } from "~/analytics/addAccountFlow";
import type { NavigationSnapshot } from "../utils/navigationSnapshot";

type CantonOnboardParams = {
  accountsToAdd: Account[];
  currency: CryptoOrTokenCurrency;
  isReonboarding?: boolean;
  accountToReonboard?: Account;
  restoreState?: NavigationSnapshot;
  addAccountFlow?: AddAccountFlowKind;
  renamings?: Record<string, string>;
};

export type CantonOnboardAccountParamList = {
  [ScreenName.CantonDisclaimer]: CantonOnboardParams;
  [ScreenName.CantonOnboardAccount]: CantonOnboardParams;
};
