import { useMemo } from "react";
import { hasAnyFunds, type AssetsByAction } from "@features/platform-quick-actions";
import type { AccountHeroPort } from "../hero/types";
import { resolveAccountHeroAvailability } from "../logic/resolveAccountHeroAvailability";

type FundedAssets = Parameters<typeof hasAnyFunds>[0];

export type AccountSupport = Readonly<{
  isCurrencySupported: boolean;
  isSendSupported: boolean;
  isReceiveSupported: boolean;
  isSwapSupported: boolean;
}>;

export type AccountHeroStatus = Pick<AccountHeroPort, "availability" | "hasFunds" | "hasActivity">;

export function useAccountHeroStatus(
  hasActivity: boolean,
  assets: FundedAssets,
  byAction: AssetsByAction<unknown>,
  { isCurrencySupported, isSendSupported, isReceiveSupported, isSwapSupported }: AccountSupport,
): AccountHeroStatus {
  return useMemo(
    () => ({
      availability: resolveAccountHeroAvailability(byAction, {
        isCurrencySupported,
        isSendSupported,
        isReceiveSupported,
        isSwapSupported,
      }),
      hasFunds: hasAnyFunds(assets),
      hasActivity,
    }),
    [
      hasActivity,
      assets,
      byAction,
      isCurrencySupported,
      isReceiveSupported,
      isSendSupported,
      isSwapSupported,
    ],
  );
}
