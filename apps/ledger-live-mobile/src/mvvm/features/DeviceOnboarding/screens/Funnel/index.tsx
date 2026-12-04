import React from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { ReconnectSheet, SuccessScreen } from "@features/flow-device-onboarding/native";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "~/context/Locale";
import { DeviceActionContent } from "LLM/components/DeviceActionContent";
import { DeviceUnlockSheet } from "LLM/features/DeviceOnboarding/components/DeviceUnlockSheet";
import { FunnelSheet } from "LLM/features/DeviceOnboarding/components/FunnelSheet";
import { QuitConfirmation } from "LLM/features/DeviceOnboarding/components/QuitConfirmation";
import { funnelTestIds } from "@features/flow-device-onboarding/testing";
import { ChecksScreen } from "LLM/features/DeviceOnboarding/screens/Checks";
import { SetupScreen } from "LLM/features/DeviceOnboarding/screens/Setup";
import { UnseededIntroKaraokeScreen } from "LLM/features/DeviceOnboarding/screens/UnseededIntroKaraoke";
import { UnseededSuccessKaraokeScreen } from "LLM/features/DeviceOnboarding/screens/UnseededSuccessKaraoke";
import { RecoverNewSeedScreen } from "LLM/features/DeviceOnboarding/screens/Recover/NewSeed";
import { RecoverRestoreScreen } from "LLM/features/DeviceOnboarding/screens/Recover/Restore";
import {
  useDeviceOnboardingFunnelViewModel,
  type DeviceOnboardingFunnelModel,
  type PowerOnSheetModel,
} from "./useDeviceOnboardingFunnelViewModel";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";

function FunnelBody({ screen }: Readonly<{ screen: DeviceOnboardingFunnelModel }>) {
  return <>{openingScreen(screen) ?? setupScreen(screen)}</>;
}

function openingScreen(screen: DeviceOnboardingFunnelModel) {
  if (screen.status === "unseededIntroKaraoke") {
    return (
      <>
        <UnseededIntroKaraokeScreen {...screen.unseededIntroKaraoke} />
        {screen.unlockSheet ? <DeviceUnlockSheet {...screen.unlockSheet} /> : null}
      </>
    );
  }
  if (screen.status === "unseededSuccessKaraoke") {
    return <UnseededSuccessKaraokeScreen {...screen.unseededSuccessKaraoke} />;
  }
  if (screen.status === "checks") {
    return (
      <>
        <ChecksScreen {...screen.checks} />
        {screen.powerOnSheet ? <PowerOnSheet {...screen.powerOnSheet} /> : null}
        {screen.reconnectSheet ? <ReconnectSheet {...screen.reconnectSheet} /> : null}
        {screen.unlockSheet ? <DeviceUnlockSheet {...screen.unlockSheet} /> : null}
      </>
    );
  }
  return null;
}

function setupScreen(screen: DeviceOnboardingFunnelModel) {
  if (screen.status === "setup") {
    return (
      <>
        <SetupScreen {...screen.setup} />
        {screen.powerOnSheet ? <PowerOnSheet {...screen.powerOnSheet} /> : null}
        {screen.reconnectSheet ? <ReconnectSheet {...screen.reconnectSheet} /> : null}
        {screen.unlockSheet ? <DeviceUnlockSheet {...screen.unlockSheet} /> : null}
      </>
    );
  }
  if (screen.status === "recoverRestore") {
    return (
      <>
        <RecoverRestoreScreen {...screen.recoverRestore} />
        {screen.unlockSheet ? <DeviceUnlockSheet {...screen.unlockSheet} /> : null}
      </>
    );
  }
  if (screen.status === "recoverNewSeed") {
    return <RecoverNewSeedScreen {...screen.recoverNewSeed} />;
  }
  if (screen.status === "success") {
    return <SuccessScreen {...screen.success} />;
  }
  if (screen.status !== "connecting" && screen.status !== "failed") return null;

  return (
    <Box lx={{ flex: 1, justifyContent: "center", gap: "s16", padding: "s16" }}>
      <Text typography="heading3SemiBold" lx={{ color: "base", textAlign: "center" }}>
        {screen.title}
      </Text>
      {screen.status === "failed" ? (
        <Button appearance="base" size="lg" isFull onPress={screen.onRetry}>
          {screen.retryLabel}
        </Button>
      ) : null}
      <Button appearance="transparent" size="lg" isFull onPress={screen.onQuit}>
        {screen.closeLabel}
      </Button>
    </Box>
  );
}

export function DeviceOnboardingFunnel() {
  const screen = useDeviceOnboardingFunnelViewModel();

  return (
    <WithDeviceOnboardingFlowPorts>
      <FunnelBody screen={screen} />
      {screen.quitConfirmation ? <QuitConfirmation {...screen.quitConfirmation} /> : null}
    </WithDeviceOnboardingFlowPorts>
  );
}

function PowerOnSheet({ deviceModelId, deviceName, onQuit }: PowerOnSheetModel) {
  const { t } = useTranslation();
  const { productName } = getDeviceModel(deviceModelId);

  return (
    <FunnelSheet testID={funnelTestIds.powerOnSheet} onQuit={onQuit}>
      <DeviceActionContent
        action="power-and-unlock"
        deviceModelId={deviceModelId}
        deviceName={deviceName}
        title={t("deviceIntentExecutor.connectDevice.states.waitingForSelectedDevice.title", {
          productName,
        })}
      />
    </FunnelSheet>
  );
}
