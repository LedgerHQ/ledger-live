import React, { useCallback, useMemo } from "react";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { useFetchCurrencyAll } from "@ledgerhq/live-common/exchange/swap/hooks/index";
import { Alert, Link, Text } from "@ledgerhq/react-ui";
import { Trans, useTranslation } from "react-i18next";
import { useSelector, useDispatch } from "LLD/hooks/redux";
import { localeSelector } from "~/renderer/reducers/settings";
import { Account } from "@ledgerhq/types-live";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { track } from "@shared/analytics";
import { useNavigate, useLocation } from "react-router";
import { useGetSwapTrackingProperties } from "~/renderer/screens/exchange/Swap2/utils";
import { useRampCatalog } from "@ledgerhq/live-common/platform/providers/RampCatalogProvider/useRampCatalog";
import { buildSwapNavigationState } from "LLD/features/Market/utils/swapNavigation";

import { openReceiveFlow } from "LLD/features/Receive";
const NotEnoughFundsToUnstake = ({
  account,
  onClose,
  page = "UndelegateFlowModal",
  messageKey = "errors.NotEnoughBalanceForUnstaking.message",
}: {
  account: Account;
  onClose: () => void;
  /** Flow the banner is shown in, reported as the source page of its Buy/Swap/Deposit clicks. */
  page?: string;
  /** Takes `currentBalance` and `assetName`. */
  messageKey?:
    | "errors.NotEnoughBalanceForUnstaking.message"
    | "cardano.claimRewards.notEnoughFunds";
}) => {
  const currency = account.currency;
  const { t } = useTranslation();
  const locale = useSelector(localeSelector);
  const accountUnit = useAccountUnit(account);
  const accountCurrentBalance = formatCurrencyUnit(accountUnit, account.spendableBalance, {
    showCode: true,
    locale: locale,
  });
  const { data: currenciesAll } = useFetchCurrencyAll();
  const isAvailableOnSwap = useMemo(
    () => currenciesAll.includes(currency.id),
    [currency.id, currenciesAll],
  );
  const { isCurrencyAvailable } = useRampCatalog();
  const isAvailableOnBuy = !!currency && isCurrencyAvailable(currency.id, "onRamp");
  const navigate = useNavigate();
  const location = useLocation();
  const swapDefaultTrack = useGetSwapTrackingProperties();
  const dispatch = useDispatch();

  const buttonSharedTrackingFields = useMemo(
    () => ({
      currency: currency.ticker,
      currencyName: currency.name,
      page,
    }),
    [currency, page],
  );

  const onPressBuy = useCallback(() => {
    track("button_clicked2", {
      button: "buy",
      ...buttonSharedTrackingFields,
    });
    navigate("/exchange", {
      state: {
        currency: currency.id,
        account: account.id,
        mode: "buy",
        returnTo: location.pathname,
      },
    });
    onClose();
  }, [buttonSharedTrackingFields, navigate, currency.id, account?.id, onClose, location.pathname]);

  const onPressSwap = useCallback(() => {
    track("button_clicked2", {
      button: "swap",
      ...buttonSharedTrackingFields,
      ...swapDefaultTrack,
    });
    navigate("/swap", {
      state: buildSwapNavigationState({
        defaultCurrency: currency,
        fromPath: location.pathname,
        account,
      }),
    });
    onClose();
  }, [
    buttonSharedTrackingFields,
    swapDefaultTrack,
    navigate,
    location,
    currency,
    account,
    onClose,
  ]);

  const onPressDeposit = useCallback(() => {
    onClose();
    track("button_clicked2", {
      button: "receive",
      ...buttonSharedTrackingFields,
    });
    dispatch(
      openReceiveFlow({
        account: account,
        sourcePage: buttonSharedTrackingFields.page,
      }),
    );
  }, [account, buttonSharedTrackingFields, dispatch, onClose]);

  const ctasSupported = useMemo(() => {
    const ctas = [];
    if (isAvailableOnBuy) {
      ctas.push({
        label: t("errors.NotEnoughBalanceForUnstaking.ctas.buy"),
        component: <Link alwaysUnderline onClick={onPressBuy} />,
      });
    }
    if (isAvailableOnSwap) {
      ctas.push({
        label: t("errors.NotEnoughBalanceForUnstaking.ctas.swap"),
        component: <Link alwaysUnderline onClick={onPressSwap} />,
      });
    }
    ctas.push({
      label: t("errors.NotEnoughBalanceForUnstaking.ctas.deposit"),
      component: <Link alwaysUnderline onClick={onPressDeposit} />,
    });
    return ctas;
  }, [isAvailableOnBuy, isAvailableOnSwap, onPressBuy, onPressDeposit, onPressSwap, t]);

  const ctasKey =
    ctasSupported.length === 3
      ? "errors.NotEnoughBalanceForUnstaking.threeCtas"
      : ctasSupported.length === 2
        ? "errors.NotEnoughBalanceForUnstaking.twoCtas"
        : "errors.NotEnoughBalanceForUnstaking.oneCta";

  return (
    <Alert
      type="error"
      containerProps={{ p: 12, borderRadius: 8 }}
      renderContent={() => (
        <>
          <Text
            variant="paragraphLineHeight"
            fontWeight="semiBold"
            color="neutral.c100"
            fontSize={13}
          >
            {t(messageKey, {
              currentBalance: accountCurrentBalance,
              assetName: accountUnit?.code,
            })}
          </Text>
          <Text
            variant="paragraphLineHeight"
            fontWeight="semiBold"
            color="neutral.c100"
            fontSize={13}
          >
            <Trans
              i18nKey={ctasKey}
              values={{
                assetName: accountUnit?.code,
                cta1Label: ctasSupported[0]?.label,
                cta2Label: ctasSupported[1]?.label,
                cta3Label: ctasSupported[2]?.label,
              }}
              components={{
                ...(ctasSupported[0] && { cta1: ctasSupported[0]?.component }),
                ...(ctasSupported[1] && { cta2: ctasSupported[1]?.component }),
                ...(ctasSupported[2] && { cta3: ctasSupported[2]?.component }),
              }}
            />
          </Text>
        </>
      )}
    />
  );
};
export default NotEnoughFundsToUnstake;
