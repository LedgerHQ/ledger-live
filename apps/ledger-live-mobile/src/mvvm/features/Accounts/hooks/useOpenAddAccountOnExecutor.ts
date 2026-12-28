import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NavigatorScreenParams } from "@react-navigation/core";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { NavigatorName, ScreenName } from "~/const";
import { useStore } from "~/context/hooks";
import {
  useNavigateToSelectDevice,
  useOpenOrAskForDevice,
} from "LLM/features/DeviceSelection/hooks/useOpenSelectDevice";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../screens/AddAccount/types";
import { checkDeviceAvailability } from "../utils/checkDeviceAvailability";

type Params = NetworkBasedAddAccountNavigator[ScreenName.AddAccountOnExecutor] & {
  currency: CryptoCurrency;
};

export type AddAccountsNavigation = {
  [NavigatorName.AddAccounts]: NavigatorScreenParams<NetworkBasedAddAccountNavigator>;
};

/**
 * Opens Add Account on the executor. With no device to connect to, opens the device list first.
 * In read-only mode, asks for a device before either.
 */
export function useOpenAddAccountOnExecutor() {
  const navigation = useNavigation<StackNavigatorNavigation<AddAccountsNavigation>>();
  const navigateToSelectDevice = useNavigateToSelectDevice();
  const store = useStore();

  const open = useCallback(
    (params: Params) => {
      // Read at call time: onboarding may have just paired a device.
      checkDeviceAvailability(store.getState(), hasDevice => {
        if (!hasDevice) {
          navigateToSelectDevice({ ...params, addAccountOnExecutor: true });
          return;
        }
        navigation.navigate(NavigatorName.AddAccounts, {
          screen: ScreenName.AddAccountOnExecutor,
          params,
        });
      });
    },
    [navigation, navigateToSelectDevice, store],
  );

  return useOpenOrAskForDevice(open);
}
