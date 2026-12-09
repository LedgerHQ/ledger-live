import { useCallback } from "react";
import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import {
  canReceive,
  isSendDisabledForFamily,
  isSwapDisabledForFamily,
} from "@ledgerhq/live-common/account/index";
import { formatCurrencyUnitFragment } from "@ledgerhq/live-common/currencies/index";
import {
  useAccountCountervalue,
  useAccountHeroStatus,
  type AccountAssetPickerProps,
  type AccountHeroPort,
} from "@features/flow-account-detail-hero";
import { useSelector } from "LLD/hooks/redux";
import { getAccountTag } from "LLD/utils/getAccountTag";
import {
  counterValueCurrencySelector,
  discreetModeSelector,
  localeSelector,
} from "~/renderer/reducers/settings";
import { useCalculateCountervalueCallback } from "~/renderer/actions/general";
import { useAccountHeroActions } from "./useAccountHeroActions";
import { usePickAccountAsset } from "./usePickAccountAsset";
import { useAccountHeroAssets } from "./useAccountHeroAssets";
import { useAssetsByAction } from "./useAssetsByAction";

function useBalanceFormatter(): AccountHeroPort["balance"]["formatter"] {
  const locale = useSelector(localeSelector);
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  return useCallback(
    (value: number) =>
      formatCurrencyUnitFragment(counterValueCurrency.units[0], new BigNumber(value), {
        locale,
        showCode: true,
      }),
    [counterValueCurrency, locale],
  );
}

export type AccountHeroPortResult = Readonly<{
  port: AccountHeroPort;
  assetPicker: AccountAssetPickerProps;
}>;

export function useAccountHeroPort(account: Account): AccountHeroPortResult {
  const discreet = useSelector(discreetModeSelector);
  const formatter = useBalanceFormatter();
  const assets = useAccountHeroAssets(account);
  const resolvedCountervalue = useAccountCountervalue(assets, useCalculateCountervalueCallback());
  const countervalue = account.currency.isTestnetFor
    ? (resolvedCountervalue ?? 0)
    : resolvedCountervalue;
  const { byAction, deactivatedCurrencyIds } = useAssetsByAction(assets);
  const { pickAsset, pickerProps } = usePickAccountAsset();
  const onAction = useAccountHeroActions(account, assets, byAction, pickAsset);

  const status = useAccountHeroStatus(account, assets, byAction, {
    isCurrencySupported: !deactivatedCurrencyIds.has(account.currency.id),
    isSendSupported: !isSendDisabledForFamily(account.currency.family),
    isReceiveSupported: canReceive(account, undefined),
    isSwapSupported: !isSwapDisabledForFamily(account.currency.family),
  });

  return {
    port: {
      platform: "desktop",
      balance: { countervalue, formatter, discreet, isLoading: false },
      tag: getAccountTag(account),
      ...status,
      onAction,
    },
    assetPicker: pickerProps,
  };
}
