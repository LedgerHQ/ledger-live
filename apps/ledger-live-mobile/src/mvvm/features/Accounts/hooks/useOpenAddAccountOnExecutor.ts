import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NavigatorScreenParams } from "@react-navigation/core";
import { NavigatorName, ScreenName } from "~/const";
import { useOpenOrAskForDevice } from "LLM/features/DeviceSelection/hooks/useOpenSelectDevice";
import { useRegionGate } from "./useRegionGate";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../screens/AddAccount/types";

type Params = NetworkBasedAddAccountNavigator[ScreenName.AddAccountOnExecutor];

type AddAccountsNavigation = {
  [NavigatorName.AddAccounts]: NavigatorScreenParams<NetworkBasedAddAccountNavigator>;
};

/** Opens Add Account on the executor, after the region check. In read-only mode, asks for a device first. */
export function useOpenAddAccountOnExecutor() {
  const navigation = useNavigation<StackNavigatorNavigation<AddAccountsNavigation>>();

  const open = useCallback(
    (params: Params) =>
      navigation.navigate(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountOnExecutor,
        params,
      }),
    [navigation],
  );

  return useRegionGate(useOpenOrAskForDevice(open));
}
