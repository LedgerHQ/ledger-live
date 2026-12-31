import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NavigatorScreenParams } from "@react-navigation/core";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { NavigatorName, ScreenName } from "~/const";
import { useStore } from "~/context/hooks";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import {
  useNavigateToSelectDevice,
  useOpenOrAskForDevice,
} from "LLM/features/DeviceSelection/hooks/useOpenSelectDevice";
import { useRegionGate } from "./useRegionGate";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../screens/AddAccount/types";

type Params = NetworkBasedAddAccountNavigator[ScreenName.AddAccountOnExecutor] & {
  currency: CryptoCurrency;
};

export type AddAccountsNavigation = {
  [NavigatorName.AddAccounts]: NavigatorScreenParams<NetworkBasedAddAccountNavigator>;
};

/**
 * Opens Add Account on the executor, after the region check. With no paired device, opens the
 * device list first. In read-only mode, asks for a device before either.
 */
export function useOpenAddAccountOnExecutor() {
  const navigation = useNavigation<StackNavigatorNavigation<AddAccountsNavigation>>();
  const navigateToSelectDevice = useNavigateToSelectDevice();
  const store = useStore();

  const open = useCallback(
    (params: Params) => {
      // Read at call time: onboarding may have just paired a device.
      if (knownDevicesSelector(store.getState()).length === 0) {
        navigateToSelectDevice({ ...params, addAccountOnExecutor: true });
        return;
      }
      navigation.navigate(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountOnExecutor,
        params,
      });
    },
    [navigation, navigateToSelectDevice, store],
  );

  return useRegionGate(useOpenOrAskForDevice(open));
}
