import React, { useCallback, useMemo } from "react";
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from "@react-navigation/native-stack";
import { useTheme } from "styled-components/native";
import { useTheme as useLumenTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { useSelector } from "~/context/hooks";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import { ScreenName } from "~/const";
import Accounts from "~/screens/Accounts";
import Account from "LLM/features/AccountDetail/AccountScreen";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import { getStackNavigationConfigV4 } from "LLM/components/Navigation/getStackNavigationConfigV4";
import ReadOnlyAccounts from "~/screens/Accounts/ReadOnly/ReadOnlyAccounts";
import ReadOnlyAssets from "~/screens/Portfolio/ReadOnlyAssets";

import Asset from "~/screens/WalletCentricAsset";
import ReadOnlyAsset from "~/screens/WalletCentricAsset/ReadOnly";
import Assets from "~/screens/Assets";

import ReadOnlyAccount from "~/screens/Account/ReadOnly/ReadOnlyAccount";

import type { AccountsNavigatorParamList } from "./types/AccountsNavigator";
import { hasNoAccountsSelector } from "~/reducers/accounts";
import { CryptoScreen } from "LLM/features/Crypto";
import { type RouteProp } from "@react-navigation/native";
import { CryptoAddressesScreen } from "LLM/features/CryptoAddresses";
import { useTranslation } from "~/context/Locale";
import type { LumenNavBarScreenOptions } from "LLM/components/Navigation";

const Stack = createNativeStackNavigator<AccountsNavigatorParamList>();

type V4AccountsScreenOptions = NativeStackNavigationOptions & {
  lumenNavBar?: LumenNavBarScreenOptions;
};

export default function AccountsNavigator() {
  const { colors } = useTheme();
  const { theme: lumenTheme } = useLumenTheme();
  const { t } = useTranslation();
  const stackNavConfig = useMemo(() => getStackNavigatorConfig(colors), [colors]);
  const stackNavConfigV4Expanded = useMemo(
    () => getStackNavigationConfigV4(lumenTheme, "expanded"),
    [lumenTheme],
  );
  const hasNoAccounts = useSelector(hasNoAccountsSelector);
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector) && hasNoAccounts;

  const cryptoAddressesScreenOptions = useMemo((): V4AccountsScreenOptions => {
    return {
      ...stackNavConfigV4Expanded,
      title: t("cryptoAddresses.title"),
    };
  }, [stackNavConfigV4Expanded, t]);

  const getCryptoScreenOptions = useCallback(
    ({
      route: cryptoRoute,
    }: {
      route: RouteProp<AccountsNavigatorParamList, ScreenName.Crypto>;
    }): V4AccountsScreenOptions => {
      const variant = cryptoRoute.params?.variant ?? "all";
      const titleByVariant: Record<typeof variant, string> = {
        stablecoin: t("crypto.stablecoinTitle"),
        stocks: t("crypto.stocksTitle"),
        crypto: t("crypto.title"),
        all: t("crypto.title"),
      };
      return {
        ...stackNavConfigV4Expanded,
        title: titleByVariant[variant],
      };
    },
    [stackNavConfigV4Expanded, t],
  );

  return (
    <Stack.Navigator>
      <Stack.Screen
        name={ScreenName.Accounts}
        component={readOnlyModeEnabled ? ReadOnlyAccounts : Accounts}
        options={{
          ...stackNavConfig,
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.Account}
        component={readOnlyModeEnabled ? ReadOnlyAccount : Account}
        options={{
          ...stackNavConfig,
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.Assets}
        component={readOnlyModeEnabled ? ReadOnlyAssets : Assets}
        options={{
          ...stackNavConfig,
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={ScreenName.CryptoAddresses}
        component={CryptoAddressesScreen}
        options={cryptoAddressesScreenOptions}
      />
      <Stack.Screen
        name={ScreenName.Crypto}
        component={CryptoScreen}
        options={getCryptoScreenOptions}
      />
      <Stack.Screen
        name={ScreenName.Asset}
        component={readOnlyModeEnabled ? ReadOnlyAsset : Asset}
        options={{
          ...stackNavConfig,
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}
