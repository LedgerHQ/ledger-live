import { useCallback } from "react";
import BigNumber from "bignumber.js";
import {
  isReceiveDisabledForFamily,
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
import { getAddressTypeTag } from "LLD/utils/getAccountTag";
import {
  counterValueCurrencySelector,
  discreetModeSelector,
  localeSelector,
} from "~/renderer/reducers/settings";
import { useCalculateCountervalueCallback } from "~/renderer/actions/general";
import { useAccountHasActivity } from "../../hooks/useAccountActivity";
import { useAccountDerivationMode } from "../../hooks/useAccountDerivationMode";
import { useAccountHeldAssets } from "../../hooks/useAccountHeldAssets";
import type { AccountDetailTarget } from "../../types";
import type { AccountAsset } from "./types";
import { useAccountHeroActions } from "./useAccountHeroActions";
import { usePickAccountAsset } from "./usePickAccountAsset";
import { useAssetsByAction } from "./useAssetsByAction";

const NO_ASSETS: readonly AccountAsset[] = [];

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

export function useAccountHeroPort(target: AccountDetailTarget): AccountHeroPortResult {
  const { accountUUID, currency } = target;
  const discreet = useSelector(discreetModeSelector);
  const formatter = useBalanceFormatter();
  const heldAssets = useAccountHeldAssets(accountUUID);
  const assets = heldAssets ?? NO_ASSETS;
  const countervalue = useAccountCountervalue(assets, useCalculateCountervalueCallback());
  const { byAction, deactivatedCurrencyIds } = useAssetsByAction(assets);
  const { pickAsset, pickerProps } = usePickAccountAsset();
  const onAction = useAccountHeroActions(target, assets, byAction, pickAsset);
  const hasActivity = useAccountHasActivity(accountUUID);
  const derivationMode = useAccountDerivationMode(accountUUID);

  const status = useAccountHeroStatus(hasActivity ?? true, assets, byAction, {
    isCurrencySupported: !deactivatedCurrencyIds.has(currency.id),
    isSendSupported: !isSendDisabledForFamily(currency.family),
    isReceiveSupported: !isReceiveDisabledForFamily(currency.family),
    isSwapSupported: !isSwapDisabledForFamily(currency.family),
  });

  return {
    port: {
      platform: "desktop",
      balance: { countervalue, formatter, discreet, isLoading: heldAssets === undefined },
      tag: derivationMode === null ? undefined : getAddressTypeTag(currency, derivationMode),
      ...status,
      onAction,
    },
    assetPicker: pickerProps,
  };
}
