import React from "react";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glow } from "@shared/ui-glow/native";
import { KARAOKE_ACTION_GLOW_SIZE, KaraokeGlow } from "@shared/ui-karaoke/native";
import { DeviceActionContent } from "@features/platform-device-action-content";
import { ChecksDrawers } from "../../components/ChecksDrawers/ChecksDrawers";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { ReconnectSheet } from "../../components/ReconnectSheet/ReconnectSheet";
import { setupTestIds } from "../../testIds";
import { SetupInfo } from "./components/SetupInfo/SetupInfo";
import { SetupStepper } from "./components/SetupStepper/SetupStepper";
import { UpdateOfferSheets } from "./components/UpdateOfferSheets/UpdateOfferSheets";
import type { SetupViewProps } from "./types";

export function SetupView({
  actionModelId,
  hasExperimentalHeader,
  deviceName,
  title,
  stepper,
  closeLabel,
  onAskLeave,
  startLabel,
  onStart,
  supportLabel,
  onContactSupport,
  unsupportedUpdate,
  errorDrawer,
  notGenuineDrawer,
  infoCard,
  suspendInfoSheet,
  reportsRecoveryKey,
  connection,
  updateOffer,
  productName,
  suspendSheets,
}: SetupViewProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const { theme, colorScheme } = useTheme();

  return (
    <Box testID={setupTestIds.screen} lx={{ flex: 1, backgroundColor: "canvas" }}>
      <Glow
        testID={setupTestIds.glow}
        showTop={false}
        showBottom
        canvasColor={theme.colors.bg.canvas}
        params={KARAOKE_ACTION_GLOW_SIZE}
        fallback={
          <KaraokeGlow isAtBottom delayMs={0} isLight={colorScheme === "light"} hasAction />
        }
      />
      <DeviceOnboardingCloseBar
        label={closeLabel}
        testID={setupTestIds.close}
        onPress={onAskLeave}
        hasExperimentalHeader={hasExperimentalHeader}
      />
      <Box lx={{ flex: 1, justifyContent: "center", paddingHorizontal: "s16" }}>
        <DeviceActionContent
          action="continue"
          deviceModelId={actionModelId}
          deviceName={deviceName}
          title={title}
        />
      </Box>
      <Box
        lx={{ gap: "s16", paddingHorizontal: "s16", paddingTop: "s16" }}
        style={{ paddingBottom: bottomInset + 24 }}
      >
        {startLabel && onStart ? (
          <Button appearance="base" size="lg" isFull testID={setupTestIds.start} onPress={onStart}>
            {startLabel}
          </Button>
        ) : null}
        {supportLabel && onContactSupport ? (
          <Button
            appearance="base"
            size="lg"
            isFull
            testID={setupTestIds.contactSupport}
            onPress={onContactSupport}
          >
            {supportLabel}
          </Button>
        ) : null}
        <SetupInfo
          card={infoCard}
          suspendSheets={suspendInfoSheet}
          reportsRecoveryKey={reportsRecoveryKey}
        />
        <SetupStepper {...stepper} />
      </Box>
      <ChecksDrawers
        testIds={setupTestIds}
        unsupportedUpdate={unsupportedUpdate}
        errorDrawer={errorDrawer}
        notGenuineDrawer={notGenuineDrawer}
      />
      <ReconnectSheet
        connection={connection}
        productName={productName}
        suspendSheets={suspendSheets}
        onQuit={onAskLeave}
      />
      <UpdateOfferSheets {...updateOffer} />
    </Box>
  );
}
