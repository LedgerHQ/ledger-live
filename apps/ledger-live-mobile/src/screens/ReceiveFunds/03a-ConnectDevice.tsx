import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, StyleSheet, LayoutChangeEvent } from "react-native";
import { useSelector } from "~/context/hooks";
import {
  getAccountCurrency,
  getMainAccount,
  getReceiveFlowError,
} from "@ledgerhq/live-common/account/index";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { Flex } from "@ledgerhq/native-ui";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenName } from "~/const";
import SelectDevice2, { SetHeaderOptionsRequest } from "~/components/SelectDevice2";
import { isOnboardingFlowSelector, readOnlyModeEnabledSelector } from "~/reducers/settings";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import ReadOnlyWarning from "./ReadOnlyWarning";
import NotSyncedWarning from "./NotSyncedWarning";
import GenericErrorView from "~/components/GenericErrorView";
import DeviceActionModal from "~/components/DeviceActionModal";
import byFamily from "../../generated/ConnectDevice";
import { ReceiveFundsStackParamList } from "~/components/RootNavigator/types/ReceiveFundsNavigator";
import {
  ReactNavigationHeaderOptions,
  StackNavigatorProps,
} from "~/components/RootNavigator/types/helpers";
import { NavigationHeaderCloseButton } from "~/components/NavigationHeaderCloseButton";
import { NavigationHeaderBackButton } from "~/components/NavigationHeaderBackButton";
import { useAppDeviceAction } from "~/hooks/deviceActions";
import { HOOKS_TRACKING_LOCATIONS } from "~/analytics/hooks/variables";

// Defines some of the header options for this screen to be able to reset back to them.
export const connectDeviceHeaderOptions = (
  onHeaderBackButtonPress: () => void,
): ReactNavigationHeaderOptions => ({
  headerRight: () => <NavigationHeaderCloseButton onPress={onHeaderBackButtonPress} />,
  headerLeft: () => <NavigationHeaderBackButton onPress={onHeaderBackButtonPress} />,
});

export default function ConnectDevice({
  navigation,
  route,
}: StackNavigatorProps<ReceiveFundsStackParamList, ScreenName.ReceiveConnectDevice>) {
  const { account, parentAccount } = useAccountScreen(route);
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const isOnboardingFlow = useSelector(isOnboardingFlowSelector);
  const [device, setDevice] = useState<Device | undefined>();
  const [isPairingFlowShown, setIsPairingFlowShown] = useState(false);
  const action = useAppDeviceAction();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const pairingFlowBottomInset = isPairingFlowShown ? bottomInset : 0;

  // Animated height to prevent layout shift during device discovery
  const animatedHeight = useSharedValue(0);
  const onLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      if (layout.height > 0) {
        animatedHeight.value = withTiming(layout.height, { duration: 200 });
      }
    },
    [animatedHeight],
  );

  const animatedStyle = useAnimatedStyle(
    () => ({
      height: animatedHeight.value > 0 ? animatedHeight.value : undefined,
    }),
    [animatedHeight],
  );

  useEffect(() => {
    const readOnlyTitle = "transfer.receive.titleReadOnly";
    if (readOnlyModeEnabled && route.params?.title !== readOnlyTitle) {
      navigation.setParams({
        title: readOnlyTitle,
      });
    }
  }, [navigation, readOnlyModeEnabled, route.params]);

  const error = useMemo(
    () => (account ? getReceiveFlowError(account, parentAccount) : null),
    [account, parentAccount],
  );

  const onResult = useCallback(
    // @ts-expect-error should be AppResult but navigation.navigate does not agree
    payload => {
      if (!account) {
        return null;
      }

      // Nb Unsetting device here caused the scanning to start again,
      // scanning causes a disconnect, which throws an error when we try to talk
      // to the device on the next step.

      return navigation.navigate(ScreenName.ReceiveVerifyAddress, {
        ...route.params,
        ...payload,
      });
    },
    [navigation, route.params, account],
  );

  const onSkipDevice = useCallback(() => {
    if (!account) return;
    navigation.navigate(ScreenName.ReceiveConfirmation, {
      ...route.params,
    });
  }, [account, navigation, route.params]);

  const onClose = useCallback(() => {
    setDevice(undefined);
  }, []);

  const onHeaderBackButtonPress = useCallback(() => {
    track("button_clicked", {
      button: "Back arrow",
      page: ScreenName.ReceiveConnectDevice,
    });
    navigation.goBack();
  }, [navigation]);

  // Reacts from request to update the screen header
  const requestToSetHeaderOptions = useCallback(
    (request: SetHeaderOptionsRequest) => {
      if (request.type === "set") {
        navigation.setOptions({
          headerLeft: request.options.headerLeft,
          headerRight: request.options.headerRight,
        });
        setIsPairingFlowShown(true);
      } else {
        // Sets back the header to its initial values set for this screen
        navigation.setOptions({
          ...connectDeviceHeaderOptions(onHeaderBackButtonPress),
        });
        setIsPairingFlowShown(false);
      }
    },
    [navigation, onHeaderBackButtonPress],
  );

  if (!account) return null;

  if (error) {
    return (
      <View style={styles.bodyError}>
        <GenericErrorView error={error} />
      </View>
    );
  }

  const mainAccount = getMainAccount(account, parentAccount);
  const currency = getAccountCurrency(mainAccount);
  if (currency.type !== "CryptoCurrency") return null; // this should not happen: currency of main account is a crypto currency
  const tokenCurrency = account && account.type === "TokenAccount" ? account.token : undefined;

  // check for coin specific UI
  const CustomConnectDevice = byFamily[currency.family as keyof typeof byFamily];
  if (CustomConnectDevice) return <CustomConnectDevice {...{ navigation, route }} />;

  if (readOnlyModeEnabled && !isOnboardingFlow) {
    return <ReadOnlyWarning continue={onSkipDevice} />;
  }

  if (!mainAccount.freshAddress) {
    return <NotSyncedWarning accountId={mainAccount.id} />;
  }

  /** Parameter used to prevent auto selection and force the user to manually select a device */
  const forceSelectDevice = "forceSelectDevice" in route.params && route.params.forceSelectDevice;

  return (
    <>
      <TrackScreen category="Deposit" name="Device Selection" />
      <Animated.View style={[{ flex: 1 }, animatedStyle]}>
        <Flex onLayout={onLayout} px={16} py={5} flex={1}>
          <Flex flex={1} style={{ paddingBottom: pairingFlowBottomInset }}>
            <SelectDevice2
              onSelect={setDevice}
              stopBleScanning={!!device}
              requestToSetHeaderOptions={requestToSetHeaderOptions}
              autoSelectLastConnectedDevice={!forceSelectDevice}
            />
          </Flex>
        </Flex>
      </Animated.View>
      <DeviceActionModal
        action={action}
        device={device}
        onResult={onResult}
        onClose={onClose}
        request={{ account: mainAccount, tokenCurrency }}
        onSelectDeviceLink={() => setDevice(undefined)}
        analyticsPropertyFlow="receive"
        location={HOOKS_TRACKING_LOCATIONS.receiveFlow}
        readOnlyModeExitSource={isOnboardingFlow ? "sync_onboarding" : "device_connection"}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bodyError: {
    flex: 1,
    flexDirection: "column",
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 16,
  },
  scroll: {
    flex: 1,
  },
  scrollContainer: {
    padding: 16,
  },
});
