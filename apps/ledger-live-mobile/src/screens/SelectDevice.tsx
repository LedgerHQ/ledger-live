import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useTheme } from "@react-navigation/native";
import { Flex } from "@ledgerhq/native-ui";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import SelectDevice from "~/components/SelectDevice2";
import { setLastConnectedDevice, exitReadOnlyMode } from "~/actions/settings";
import { useDispatch } from "~/context/hooks";
import type { ScreenTrackingParams } from "./ConnectDevice";

// Called from a bunch of different navigators with different params…
export default function SelectDeviceScreen({
  navigation,
  route,
}: NativeStackScreenProps<{ [key: string]: object }>) {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const onNavigate = useCallback(
    (device: Device) => {
      // Assumes that it will always navigate to a "ConnectDevice"
      // type of component accepting mostly the same params as this one.
      navigation.navigate(route.name.replace("SelectDevice", "ConnectDevice"), {
        ...route.params,
        device,
      });
    },
    [navigation, route.name, route.params],
  );

  const onSelect = useCallback(
    (device: Device) => {
      dispatch(setLastConnectedDevice(device));
      dispatch(exitReadOnlyMode("device_connection"));
      onNavigate(device);
    },
    [dispatch, onNavigate],
  );

  // Does not react to an header update request: too many flows use this screen.
  // Keeping the header from the original flow.
  const requestToSetHeaderOptions = useCallback(() => undefined, []);

  /** Parameter used to prevent auto selection and force the user to manually select a device */
  const forceSelectDevice = "forceSelectDevice" in route.params && route.params.forceSelectDevice;

  const { screenTrackingProperties }: ScreenTrackingParams = route.params;

  return (
    <SafeAreaView
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
        },
      ]}
    >
      <TrackScreen
        category={route.name.replace("SelectDevice", "")}
        name="SelectDevice"
        {...screenTrackingProperties}
      />
      <Flex px={16} pb={8} flex={1}>
        <SelectDevice
          onSelect={onSelect}
          requestToSetHeaderOptions={requestToSetHeaderOptions}
          autoSelectLastConnectedDevice={!forceSelectDevice}
        />
      </Flex>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContainer: {
    padding: 16,
  },
});
