import React, { useEffect, useRef } from "react";
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Link,
  useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { DeviceStatusAvatar } from "./DeviceStatusAvatar";
import { DeviceStatusConnectionStep } from "./DeviceStatusConnectionStep";
import { DeviceStatusFacts } from "./DeviceStatusFacts";
import { DeviceStatusRows } from "./DeviceStatusRows";
import { DeviceStatusTopRow } from "./DeviceStatusTopRow";
import type { DeviceStatusViewProps } from "./DeviceStatusView.types";
import { toneOf } from "./deviceStatusVisuals";

export function DeviceStatusView({
  activeDevice,
  verdict,
  pulseKey,
  minutesSinceConnected,
  isOpen,
  rows,
  connection,
  onOpen,
  onClose,
  onSelectRow,
  onReconnect,
  onManageDevices,
}: DeviceStatusViewProps) {
  const { t } = useTranslation();
  const sheetRef = useBottomSheetRef();
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [isOpen, sheetRef]);

  if (!activeDevice) return null;
  const tone = toneOf(verdict);

  return (
    <>
      <DeviceStatusAvatar
        glyph={activeDevice.glyph}
        tone={tone}
        pulseKey={pulseKey}
        accessibilityLabel={`${activeDevice.name}: ${t(`deviceStatus.verdict.${verdict}`)}`}
        onPress={onOpen}
      />
      <BottomSheet
        ref={sheetRef}
        enableDynamicSizing
        snapPoints={null}
        hideHandle
        onDismiss={() => {
          if (isOpenRef.current) onClose();
        }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingBottom: 32 }}
          testID="device-status-sheet"
        >
          <BottomSheetHeader density="expanded" />
          <Box lx={{ paddingHorizontal: "s16" }}>
            {connection.type === "idle" ? (
              <>
                <DeviceStatusTopRow
                  device={activeDevice}
                  verdict={verdict}
                  minutesSinceConnected={minutesSinceConnected}
                  onReconnect={onReconnect}
                />
                <DeviceStatusFacts
                  device={activeDevice}
                  verdict={verdict}
                  onReconnect={onReconnect}
                />
                <DeviceStatusRows rows={rows} verdict={verdict} onSelectRow={onSelectRow} />
                <Box lx={{ alignItems: "center", marginTop: "s24" }}>
                  <Link
                    appearance="gray"
                    size="sm"
                    underline={false}
                    onPress={onManageDevices}
                    testID="device-status-manage-devices"
                  >
                    {t("deviceStatus.manageDevices")}
                  </Link>
                </Box>
              </>
            ) : (
              <DeviceStatusConnectionStep connection={connection} />
            )}
          </Box>
        </BottomSheetScrollView>
      </BottomSheet>
    </>
  );
}
