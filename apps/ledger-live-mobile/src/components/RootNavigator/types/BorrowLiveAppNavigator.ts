import type { BorrowEntrySource } from "@features/platform-borrow";
import { ScreenName } from "~/const";

export type BorrowLiveAppNavigatorParamList = {
  [ScreenName.Borrow]: {
    action?: "go-back";
    intent?: "dashboard" | "deposit";
    collateralCurrencyId?: string;
    loanCurrencyId?: string;
    source?: BorrowEntrySource;
    openId?: string;
  };
};
