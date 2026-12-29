import React from "react";
import { StyleSheet, View } from "react-native";
import { ConnectKnownOrNewDevice } from "LLM/components/ConnectKnownOrNewDevice";
import { LNUpsellBanner } from "LLM/features/LNUpsell";
import DeviceActionModal from "~/components/DeviceActionModal";
import { DeviceLockedCheckDrawer } from "~/components/SelectDevice2/DeviceLockedCheckDrawer";
import { HOOKS_TRACKING_LOCATIONS } from "~/analytics/hooks/variables";
import { ExploreDevicesRow } from "./components/ExploreDevicesRow";
import type { MyWalletDeviceListViewProps } from "./types";

export function MyWalletDeviceListView({
  isAdding,
  topInset,
  bottomInset,
  isPaused,
  onConnected,
  onAddModeChange,
  onDeviceNotFound,
  onAddDevice,
  onExploreDevices,
  deviceToCheck,
  onDeviceUnlocked,
  onCloseLockedCheck,
  device,
  action,
  onResult,
  onCloseModal,
  onModalHide,
  registerDeviceSelection,
}: Readonly<MyWalletDeviceListViewProps>) {
  return (
    <>
      <View
        style={[
          styles.content,
          isAdding && [styles.fill, { paddingTop: topInset, paddingBottom: bottomInset }],
        ]}
        testID="my-wallet-device-list"
      >
        {/* The same parent in the Add mode, so that the component does not remount. */}
        <View style={isAdding ? styles.fill : undefined}>
          <ConnectKnownOrNewDevice
            sourceFlow="my_wallet"
            onConnected={onConnected}
            onAddModeChange={onAddModeChange}
            isPaused={isPaused}
            onDeviceNotFound={onDeviceNotFound}
            onAddDevice={onAddDevice}
            listFooter={<ExploreDevicesRow onPress={onExploreDevices} />}
          >
            <LNUpsellBanner location="profile" />
          </ConnectKnownOrNewDevice>
        </View>
      </View>
      <DeviceLockedCheckDrawer
        isOpen={deviceToCheck !== null}
        device={deviceToCheck}
        onDeviceUnlocked={onDeviceUnlocked}
        onClose={onCloseLockedCheck}
      />
      <DeviceActionModal
        device={device}
        action={action}
        request={null}
        onResult={onResult}
        onClose={onCloseModal}
        onModalHide={onModalHide}
        registerDeviceSelection={registerDeviceSelection}
        location={HOOKS_TRACKING_LOCATIONS.myLedgerDashboard}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 16 },
  fill: { flex: 1, flexShrink: 1 },
});
