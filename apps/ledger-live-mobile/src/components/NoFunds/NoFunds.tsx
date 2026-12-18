import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import React, { useMemo, useCallback } from "react";
import { Text, Flex, IconsLegacy, Box } from "@ledgerhq/native-ui";
import { useRampCatalog } from "@ledgerhq/live-common/platform/providers/RampCatalogProvider/useRampCatalog";
import { useTranslation } from "~/context/Locale";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { IconType } from "@ledgerhq/native-ui/components/Icon/type";
import { StyleProp, ViewStyle } from "react-native";
import CoinsIcon from "./CoinsIcon";
import TransferButton from "../TransferButton";
import { NavigatorName, ScreenName } from "~/const";
import { usePageNameFromRoute } from "~/analytics";
import type { NoFundsNavigatorParamList } from "../RootNavigator/types/NoFundsNavigator";
import { StackNavigatorProps } from "../RootNavigator/types/helpers";
import { Currency } from "@domain/entity-currency";
import { TokenCurrency } from "@domain/entity-currency-token";
import { useFetchCurrencyAll } from "@ledgerhq/live-common/exchange/swap/hooks/index";
import {
  getAccountCurrency,
  getMainAccount,
  isTokenAccount,
} from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { isReceiveDisabledForFamily } from "@ledgerhq/live-common/account/index";
import { navigateToSwapTab } from "~/screens/Swap/navigation/navigateToSwapTab";
import { BaseNavigatorStackParamList } from "../RootNavigator/types/BaseNavigator";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { useSelector } from "~/context/hooks";
import { flattenAccountsSelector } from "~/reducers/accounts";
import { useReceiveRoute } from "LLM/features/Receive/hooks/useReceiveRoute";

const useText = (
  entryPoint: "noFunds" | "getFunds",
  ticker: Currency["ticker"] | TokenCurrency["ticker"],
) => {
  const { t } = useTranslation();

  const textMap = {
    noFunds: {
      title: t("stake.noFundsModal.text", { coin: ticker }),
      body: t("stake.noFundsModal.description"),
    },
    getFunds: {
      title: t("stake.getFundsModal.text", { coin: ticker }),
      body: undefined,
    },
  };

  return textMap[entryPoint];
};

type Props = StackNavigatorProps<NoFundsNavigatorParamList, ScreenName.NoFunds>;

type ButtonItem = {
  title: string;
  description: string;
  tag?: string;
  Icon: IconType;
  onPress?: (() => void) | null;
  disabled?: boolean;
  event?: string;
  eventProperties?: Parameters<typeof track>[1];
  style?: StyleProp<ViewStyle>;
  rightArrow: boolean;
};

function getSwapAccountParams(
  account: AccountLike,
  parentAccount: Account | undefined,
  isAccountInStore: boolean,
  isParentInStore: boolean,
) {
  if (isAccountInStore) return { defaultAccount: account, defaultParentAccount: parentAccount };
  if (isParentInStore) return { defaultAccount: parentAccount };
  return {};
}

/** Entry point is either "stake" button but user has insufficient funds in account, or "Get <ticker>" button on Earn dashboard, so text differs accordingly.  */
export default function NoFunds({ route }: Readonly<Props>) {
  const { t } = useTranslation();
  const { data: currenciesAll } = useFetchCurrencyAll();
  const { account, parentAccount, entryPoint } = route.params;
  const navigation = useNavigation();
  const currency = getAccountCurrency(account);

  const { isCurrencyAvailable } = useRampCatalog();

  const availableOnBuy = !!currency && isCurrencyAvailable(currency.id, "onRamp");

  const swapAvailableIds = currenciesAll;

  const receiveFamily = getMainAccount(account, parentAccount).currency.family;
  const availableOnReceive = !isReceiveDisabledForFamily(receiveFamily);

  const availableOnSwap = useMemo(() => {
    return currency && swapAvailableIds.includes(currency.id);
  }, [currency, swapAvailableIds]);

  const accounts = useSelector(flattenAccountsSelector);
  const isAccountInStore = useMemo(
    () => accounts.some(a => a.id === account.id),
    [accounts, account.id],
  );
  const isParentInStore = useMemo(
    () => !!parentAccount && accounts.some(a => a.id === parentAccount.id),
    [accounts, parentAccount],
  );

  const page = usePageNameFromRoute();
  const onNavigate = useCallback(
    (name: string, options?: object) => {
      (navigation as NativeStackNavigationProp<{ [key: string]: object | undefined }>).navigate(
        name,
        options,
      );
    },
    [navigation],
  );

  const getReceiveRoute = useReceiveRoute();
  const onReceiveFunds = useCallback(() => {
    track("button_clicked", {
      button: "receive",
      page,
    });

    const shouldCreateTokenAccount =
      account.type === "TokenAccount" &&
      !parentAccount?.subAccounts?.some(subAccount => subAccount.id === account.id);

    const [navigator, params] = getReceiveRoute({
      accountId: account.id,
      parentId: parentAccount?.id,
      currency,
      createTokenAccount: shouldCreateTokenAccount,
    });
    if (
      navigator === NavigatorName.ReceiveFunds &&
      params?.screen === ScreenName.ReceiveConfirmation
    ) {
      onNavigate(navigator, { ...params, params: { ...params.params, account } });
    } else {
      onNavigate(navigator, params);
    }
  }, [getReceiveRoute, account, currency, onNavigate, page, parentAccount]);

  const onSwap = useCallback(() => {
    track("button_clicked", {
      button: "swap",
      page,
    });
    navigateToSwapTab({
      navigation: navigation as unknown as NativeStackNavigationProp<BaseNavigatorStackParamList>,
      params: {
        defaultCurrency: currency,
        fromPath: page,
        ...getSwapAccountParams(account, parentAccount, isAccountInStore, isParentInStore),
      },
    });
  }, [account, currency, isAccountInStore, isParentInStore, navigation, page, parentAccount]);

  const onBuy = useCallback(() => {
    track("button_clicked", {
      button: "buy",
      page,
    });
    onNavigate(NavigatorName.Exchange, {
      screen: ScreenName.ExchangeBuy,
      params: {
        defaultAccountId: isTokenAccount(account) ? parentAccount?.id : account.id,
        defaultCurrencyId: currency.id,
      },
    });
  }, [page, onNavigate, account, parentAccount, currency.id]);

  const buttonsList: ButtonItem[] = [
    {
      title: t("stake.noFundsModal.options.buy.title"),
      description: t("stake.noFundsModal.options.buy.body"),
      Icon: IconsLegacy.PlusMedium,
      onPress: onBuy,
      disabled: !availableOnBuy,
      rightArrow: true,
    },
    {
      title: t("stake.noFundsModal.options.swap.title"),
      description: t("stake.noFundsModal.options.swap.body"),
      Icon: IconsLegacy.BuyCryptoMedium,
      onPress: onSwap,
      disabled: !availableOnSwap,
      rightArrow: true,
    },
    {
      title: t("stake.noFundsModal.options.receive.title"),
      description: t("stake.noFundsModal.options.receive.body"),
      onPress: onReceiveFunds,
      Icon: IconsLegacy.ArrowBottomMedium,
      disabled: !availableOnReceive,
      rightArrow: true,
    },
  ];

  const text = useText(entryPoint === "get-funds" ? "getFunds" : "noFunds", currency.ticker);
  return (
    <Flex style={{ height: "100%" }} justifyContent="center">
      <TrackScreen category="NoFundsFlow" name="ServiceModal" />
      <Flex mx={45}>
        <Flex alignItems="center">
          <CoinsIcon />
        </Flex>
        <Text variant="h4" textAlign="center" mt={10}>
          {text.title}
        </Text>
        <Text variant="body" textAlign="center" color="neutral.c70" mt={6}>
          {text.body}
        </Text>
      </Flex>
      <Flex my={8} mx={6}>
        {buttonsList
          .filter(button => !button.disabled)
          .map((button, index) => (
            <Box mb={index === buttonsList.length - 1 ? 0 : 8} key={button.title}>
              <TransferButton {...button} />
            </Box>
          ))}
      </Flex>
    </Flex>
  );
}
