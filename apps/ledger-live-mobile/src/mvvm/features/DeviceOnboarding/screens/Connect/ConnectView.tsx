import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { ConnectNewDevice } from "LLM/components/ConnectNewDevice";
import { LanguagePrompt } from "~/screens/SyncOnboarding/LanguagePrompt";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar";
import { DeviceUnlockSheet } from "../../components/DeviceUnlockSheet";
import type { DeviceOnboardingConnectModel } from "./useDeviceOnboardingConnectViewModel";

export function ConnectView({
  closeLabel,
  showDeviceList,
  unlockSheet,
  languagePrompt,
  onConnected,
  onClose,
  onDeviceNotFound,
}: DeviceOnboardingConnectModel) {
  const { bottom } = useSafeAreaInsets();

  return (
    <Box lx={{ flex: 1, backgroundColor: "canvas" }} style={{ paddingBottom: bottom }}>
      <DeviceOnboardingCloseBar
        label={closeLabel}
        testID="onboarding-connect-close"
        onPress={onClose}
      />
      <Box lx={{ flex: 1 }}>
        {showDeviceList ? (
          <ConnectNewDevice
            sourceFlow="onboarding"
            onConnected={onConnected}
            onClose={onClose}
            onDeviceNotFound={onDeviceNotFound}
          />
        ) : null}
      </Box>
      {unlockSheet ? <DeviceUnlockSheet {...unlockSheet} /> : null}
      {languagePrompt ? <LanguagePrompt {...languagePrompt} /> : null}
    </Box>
  );
}
