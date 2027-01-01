import { useCallback } from "react";
import { Linking } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import { getAddressExplorer, getDefaultExplorerView } from "@domain/entity-currency-crypto";

export const usePolkadotNavigation = (account: PolkadotAccount) => {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();

  const navigateTo = useCallback(
    (navigator: string, screen: string, params?: object) => {
      navigation.navigate(navigator, { screen, params: { ...params, accountId: account.id } });
    },
    [account.id, navigation],
  );

  const openExplorer = useCallback(
    (address?: string | null) => {
      const explorerView = getDefaultExplorerView(account.currency);
      const url = address && explorerView && getAddressExplorer(explorerView, address);
      if (url) Linking.openURL(url);
    },
    [account.currency],
  );

  return { navigateTo, openExplorer };
};
