import { useMemo } from "react";
import { AccountLike, Account } from "@ledgerhq/types-live";
import {
  getAccountCurrency,
  getMainAccount,
  getAccountSpendableBalance,
  isSendDisabledForFamily,
  isReceiveDisabledForFamily,
  isSwapDisabledForFamily,
} from "@ledgerhq/live-common/account/index";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { useSelector } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { IconsLegacy } from "@ledgerhq/native-ui";
import { useRampCatalog } from "@ledgerhq/live-common/platform/providers/RampCatalogProvider/useRampCatalog";
import { useFeature } from "@features/platform-feature-flags";
import { useNewSendFlowFeature } from "LLM/features/Send/hooks/useNewSendFlowFeature";
import { DefaultTheme } from "styled-components/native";
import { NavigatorName, ScreenName } from "~/const";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import perFamilyAccountActions from "../../../generated/accountActions";

import ZeroBalanceDisabledModalContent from "~/components/FabActions/modals/ZeroBalanceDisabledModalContent";
import { ActionButtonEvent } from "~/components/FabActions";
import { PtxToast } from "~/components/Toast/PtxToast";
import { useFetchCurrencyAll } from "@ledgerhq/live-common/exchange/swap/hooks/index";
import { walletSelector } from "~/reducers/wallet";
import { useStake } from "LLM/hooks/useStake/useStake";
import { useOpenSwap } from "LLM/features/Swap";
import { getSendFlowTrackingProperties } from "LLM/features/Send/utils/tracking";
import { RECEIVE_SOURCES } from "@features/flow-receive";
import { useReceiveRoute } from "LLM/features/Receive/hooks/useReceiveRoute";

type Props = {
  account: AccountLike;
  parentAccount?: Account;
  colors?: DefaultTheme["colors"];
};

const iconBuy = IconsLegacy.PlusMedium;
const iconSell = IconsLegacy.MinusMedium;
const iconSwap = IconsLegacy.BuyCryptoMedium;

export default function useAccountActions({ account, parentAccount, colors }: Props): {
  mainActions: ActionButtonEvent[];
  secondaryActions: ActionButtonEvent[];
} {
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const route = useRoute();
  const navigation = useNavigation<StackNavigatorNavigation<BaseNavigatorStackParamList>>();
  const { t } = useTranslation();
  const walletState = useSelector(walletSelector);

  const ptxServiceCtaScreens = useFeature("ptxServiceCtaScreens");
  const evmNativeStakingFeature = useFeature("evmNativeStaking");
  const llmTezosStaking = useFeature("llmTezosStaking");
  const llmIcpStaking = useFeature("llmIcpStaking");

  const isPtxServiceCtaScreensDisabled = useMemo(
    () => !(ptxServiceCtaScreens?.enabled ?? true),
    [ptxServiceCtaScreens],
  );

  const currency = getAccountCurrency(account);

  const { getCanStakeUsingLedgerLive, getCanStakeUsingPlatformApp, getRouteParamsForPlatformApp } =
    useStake();

  const canStakeUsingLedgerLive = useMemo(
    () => getCanStakeUsingLedgerLive(currency.id),
    [getCanStakeUsingLedgerLive, currency.id],
  );
  const canStakeUsingPlatformApp = useMemo(
    () => getCanStakeUsingPlatformApp(currency.id),
    [getCanStakeUsingPlatformApp, currency.id],
  );
  const evmNativeStakingSupportedCurrencyIds =
    evmNativeStakingFeature?.params?.supportedCurrencyIds ?? [];
  const canStakeUsingEvmNativeStaking = Boolean(
    evmNativeStakingFeature?.enabled && evmNativeStakingSupportedCurrencyIds.includes(currency.id),
  );
  const canStakeThroughLedgerLive = canStakeUsingLedgerLive || canStakeUsingEvmNativeStaking;
  const shouldShowLedgerLiveStakeAction = canStakeThroughLedgerLive && !canStakeUsingPlatformApp;

  const balance = getAccountSpendableBalance(account);
  const isZeroBalance = !balance.gt(0);
  const mainAccount = getMainAccount(account, parentAccount);
  const bridge = useAccountBridge(mainAccount);
  // @ts-expect-error issue in typing
  const decorators = perFamilyAccountActions[mainAccount?.currency?.family];

  const { isCurrencyAvailable } = useRampCatalog();

  const canBeBought = !!currency && isCurrencyAvailable(currency.id, "onRamp");
  const canBeSold = !!currency && isCurrencyAvailable(currency.id, "offRamp");

  const { data: currenciesAll } = useFetchCurrencyAll();
  const availableOnSwap =
    !!currency &&
    !isSwapDisabledForFamily(mainAccount.currency.family) &&
    currenciesAll.includes(currency.id);
  const { handleOpenSwap } = useOpenSwap({
    currency,
    sourceScreenName: route.name,
    defaultAccount: account,
    defaultParentAccount: parentAccount,
  });

  const extraSendActionParams = useMemo(
    () =>
      decorators && decorators.getExtraSendActionParams
        ? decorators.getExtraSendActionParams({ account, parentAccount })
        : {},
    [account, parentAccount, decorators],
  );

  const extraReceiveActionParams = useMemo(
    () =>
      decorators && decorators.getExtraReceiveActionParams
        ? decorators.getExtraReceiveActionParams({ account, parentAccount })
        : {},
    [account, parentAccount, decorators],
  );

  const actionButtonSwap: ActionButtonEvent = useMemo(
    () => ({
      id: "swap",
      customHandler: handleOpenSwap,
      label: t("account.swap", { currency: currency.name }),
      Icon: iconSwap,
      disabled: false,
      event: "Swap Crypto Account Button",
      eventProperties: { currency: currency.ticker, currencyName: currency.name },
    }),
    [currency, handleOpenSwap, t],
  );

  const actionButtonBuy: ActionButtonEvent = useMemo(
    () => ({
      id: "buy",
      disabled: isPtxServiceCtaScreensDisabled,
      modalOnDisabledClick: {
        component: PtxToast,
      },
      navigationParams: [
        NavigatorName.Exchange,
        {
          screen: ScreenName.ExchangeBuy,
          params: {
            defaultCurrencyId: currency?.id,
            defaultAccountId: account?.id,
          },
        },
      ],
      label: t("account.buy"),
      Icon: iconBuy,
      event: "Buy Crypto Account Button",
      eventProperties: {
        currency: currency.ticker,
        currencyName: currency.name,
      },
    }),
    [isPtxServiceCtaScreensDisabled, currency, account, t],
  );

  const actionButtonSell: ActionButtonEvent = useMemo(
    () => ({
      id: "sell",
      navigationParams: [
        NavigatorName.Exchange,
        {
          screen: ScreenName.ExchangeSell,
          params: {
            defaultCurrencyId: currency?.id,
            defaultAccountId: account?.id,
          },
        },
      ],
      label: t("account.sell"),
      Icon: iconSell,
      disabled: isPtxServiceCtaScreensDisabled || isZeroBalance,
      modalOnDisabledClick: {
        component: isPtxServiceCtaScreensDisabled ? PtxToast : ZeroBalanceDisabledModalContent,
      },
      event: "Sell Crypto Account Button",
      eventProperties: {
        currency: currency.ticker,
        currencyName: currency.name,
      },
    }),
    [isPtxServiceCtaScreensDisabled, currency, account, t, isZeroBalance],
  );

  const { isEnabledForFamily } = useNewSendFlowFeature();
  const shouldUseNewFlow = isEnabledForFamily(mainAccount.currency.family, mainAccount.currency.id);

  const SendAction = useMemo(
    () => ({
      id: "send",
      navigationParams: [
        NavigatorName.SendFunds,
        {
          screen: ScreenName.SendSelectRecipient,
        },
      ],
      label: t("account.send"),
      event: "AccountSend",
      Icon: IconsLegacy.ArrowTopMedium,
      disabled: isZeroBalance,
      modalOnDisabledClick: {
        component: ZeroBalanceDisabledModalContent,
      },
      ...extraSendActionParams,
      ...(shouldUseNewFlow && {
        navigationParams: [
          NavigatorName.SendFlow,
          {
            params: {
              account,
              parentAccount,
            },
          },
        ],
      }),
      additionalPropertiesByEventType: {
        button_clicked: getSendFlowTrackingProperties(account, parentAccount, shouldUseNewFlow),
      },
    }),
    [shouldUseNewFlow, account, parentAccount, extraSendActionParams, t, isZeroBalance],
  );

  const getReceiveRoute = useReceiveRoute();
  const ReceiveAction = useMemo(
    () => ({
      id: "receive",
      // The route is read on press: the flag or the account data may change after render.
      customHandler: () =>
        navigation.navigate(
          ...getReceiveRoute({
            accountId: account.id,
            parentId: parentAccount?.id,
            currency,
            source: RECEIVE_SOURCES.accountPage,
          }),
        ),
      label: t("account.receive"),
      event: "AccountReceive",
      Icon: IconsLegacy.ArrowBottomMedium,
      additionalPropertiesByEventType: {
        button_clicked: { flow: "receive", source: RECEIVE_SOURCES.accountPage },
      },
      ...extraReceiveActionParams,
    }),
    [
      getReceiveRoute,
      navigation,
      extraReceiveActionParams,
      t,
      account.id,
      parentAccount?.id,
      currency,
    ],
  );

  const platformStakeRoute = useMemo(
    () => getRouteParamsForPlatformApp(account, walletState, parentAccount),
    [getRouteParamsForPlatformApp, account, walletState, parentAccount],
  );

  const StakeAction = useMemo(
    () =>
      canStakeUsingPlatformApp && platformStakeRoute
        ? {
            id: "stake",
            disabled: isZeroBalance,
            navigationParams: [NavigatorName.Base, platformStakeRoute],
            label: t("account.stake"),
            Icon: IconsLegacy.CoinsMedium,
            event: "button_clicked",
            eventProperties: {
              button: "stake",
              currency: currency.ticker,
              page: "Account Page",
              isRedirectConfig: true,
              partner: platformStakeRoute?.params?.platform,
            },
          }
        : null,
    [canStakeUsingPlatformApp, platformStakeRoute, isZeroBalance, t, currency.ticker],
  );

  const familySpecificMainActions: Array<ActionButtonEvent> = useMemo(
    () =>
      decorators?.getMainActions?.({
        walletState,
        account,
        parentAccount,
        colors,
        parentRoute: route,
        evmNativeStakingFeature,
        llmTezosStaking,
        llmIcpStaking,
        canStakeUsingLedgerLive,
        bridge,
        isNewSendFlowEnabled: shouldUseNewFlow,
      }) ?? [],
    [
      walletState,
      account,
      parentAccount,
      colors,
      route,
      decorators,
      evmNativeStakingFeature,
      llmTezosStaking,
      llmIcpStaking,
      canStakeUsingLedgerLive,
      bridge,
      shouldUseNewFlow,
    ],
  );

  const mainActions = useMemo(() => {
    const family = mainAccount.currency.family;
    const canSend = !readOnlyModeEnabled && !isSendDisabledForFamily(family);
    const canReceive = !isReceiveDisabledForFamily(family);

    return [
      ...(availableOnSwap ? [actionButtonSwap] : []),
      ...(!readOnlyModeEnabled && canBeBought ? [actionButtonBuy] : []),
      ...(!readOnlyModeEnabled && canBeSold ? [actionButtonSell] : []),
      ...(!readOnlyModeEnabled && canStakeUsingPlatformApp && !!StakeAction ? [StakeAction] : []),
      ...(!readOnlyModeEnabled
        ? familySpecificMainActions.filter(
            action => action.id !== "stake" || shouldShowLedgerLiveStakeAction,
          ) // keep the Ledger Live stake action only when no platform app stake action is available
        : []),
      ...(canSend ? [SendAction] : []),
      ...(canReceive ? [ReceiveAction] : []),
    ];
  }, [
    availableOnSwap,
    readOnlyModeEnabled,
    canBeBought,
    canBeSold,
    canStakeUsingPlatformApp,
    StakeAction,
    familySpecificMainActions,
    shouldShowLedgerLiveStakeAction,
    actionButtonSwap,
    actionButtonBuy,
    actionButtonSell,
    SendAction,
    ReceiveAction,
    mainAccount.currency.family,
  ]);

  const familySpecificSecondaryActions = useMemo(
    () =>
      (decorators &&
        decorators.getSecondaryActions &&
        decorators.getSecondaryActions({
          account,
          parentAccount,
          colors,
          parentRoute: route,
        })) ||
      [],
    [decorators, account, parentAccount, colors, route],
  );

  const secondaryActions = useMemo(
    () => [...familySpecificSecondaryActions],
    [familySpecificSecondaryActions],
  );

  return {
    mainActions,
    secondaryActions,
  };
}
