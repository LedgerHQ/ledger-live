import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Button,
  Link,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Pressable,
  Pulse,
  SelectList,
  SelectListContent,
  SelectListItem,
  SelectListItemContent,
  SelectListItemDescription,
  SelectListItemLeading,
  SelectListItemText,
  Spinner,
  Spot,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
  Tag,
  Text,
  useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { Bluetooth, Flex, Nano, NanoGen5, Stax, Usb } from "@ledgerhq/lumen-ui-rnative/symbols";
import { DeviceVerdicts, type DeviceVerdict } from "@features/platform-device-kit";
import { useTranslation } from "@shared/i18n";
import type {
  DeviceStatusActiveDevice,
  DeviceStatusConnection,
  DeviceStatusGlyph,
  DeviceStatusRow,
} from "./DeviceStatus.types";
import type { DeviceStatusViewProps } from "./DeviceStatusView.types";

const AVATAR_SIZE = 48;
const PULSE_DURATION_MS = 1300;

const GLYPHS = { nano: Nano, nanoGen5: NanoGen5, flex: Flex, stax: Stax } as const;

type Tone = "success" | "warning" | "muted";

const toneOf = (verdict: DeviceVerdict): Tone => {
  if (verdict === DeviceVerdicts.Ready) return "success";
  if (verdict === DeviceVerdicts.NotConnected) return "muted";
  return "warning";
};

const TAG_APPEARANCE = { success: "success", warning: "warning", muted: "gray" } as const;

function DeviceStatusAvatar({
  glyph,
  tone,
  pulseKey,
  accessibilityLabel,
  onPress,
}: Readonly<{
  glyph: DeviceStatusGlyph;
  tone: Tone;
  pulseKey: string;
  accessibilityLabel: string;
  onPress: () => void;
}>) {
  const previousKey = useRef(pulseKey);
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    if (previousKey.current === pulseKey) return;
    previousKey.current = pulseKey;
    setIsPulsing(true);
    const timeout = setTimeout(() => setIsPulsing(false), PULSE_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [pulseKey]);

  const styles = useStyleSheet(
    theme => ({
      button: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: theme.borderRadius.full,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        backgroundColor: theme.colors.bg.muted,
      },
      overlay: { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 },
      ring: {
        flex: 1,
        borderRadius: theme.borderRadius.full,
        borderWidth: 2,
        borderColor: theme.colors.border[tone],
      },
    }),
    [tone],
  );
  const Glyph = GLYPHS[glyph];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID="topbar-device-status"
    >
      <View style={styles.button}>
        <Glyph size={24} />
        <Pulse animate={isPulsing} timing={{ duration: 300 }} style={styles.overlay}>
          <View style={styles.ring} pointerEvents="none" />
        </Pulse>
      </View>
    </Pressable>
  );
}

function SectionTitle({ children }: Readonly<{ children: string }>) {
  return (
    <Subheader lx={{ marginTop: "s24", marginBottom: "s4" }}>
      <SubheaderRow>
        <SubheaderTitle>{children}</SubheaderTitle>
      </SubheaderRow>
    </Subheader>
  );
}

function TopRow({
  device,
  verdict,
  onReconnect,
}: Readonly<{
  device: DeviceStatusActiveDevice;
  verdict: DeviceVerdict;
  onReconnect: () => void;
}>) {
  const { t } = useTranslation();
  const tone = toneOf(verdict);
  return (
    <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
      <Spot size={48} icon={GLYPHS[device.glyph]} />
      <Box lx={{ flex: 1, gap: "s4" }}>
        <Text
          typography="heading4SemiBold"
          lx={{ color: "base" }}
          numberOfLines={1}
          testID="device-status-active-name"
        >
          {device.name}
        </Text>
        <Text typography="body3" lx={{ color: tone }} numberOfLines={2}>
          {t(`deviceStatus.reason.${verdict}`)}
        </Text>
      </Box>
      {verdict === DeviceVerdicts.NotConnected ? (
        <Button appearance="base" size="sm" onPress={onReconnect} testID="device-status-reconnect">
          {t("deviceStatus.reconnect")}
        </Button>
      ) : (
        <Tag
          size="md"
          appearance={TAG_APPEARANCE[tone]}
          label={t(`deviceStatus.verdict.${verdict}`)}
          testID={`device-status-verdict-${verdict}`}
        />
      )}
    </Box>
  );
}

function Facts({ device }: Readonly<{ device: DeviceStatusActiveDevice }>) {
  const { t } = useTranslation();
  if (!device.isConnected) return null;
  const transportIcon = { bluetooth: Bluetooth, usb: Usb }[device.transport];
  return (
    <Box lx={{ flexDirection: "row", gap: "s8", marginTop: "s16" }}>
      <Tag
        size="sm"
        appearance="gray"
        icon={transportIcon}
        label={t(`deviceStatus.transport.${device.transport}`)}
      />
      {device.batteryPercent === undefined ? null : (
        <Tag
          size="sm"
          appearance="gray"
          label={t("deviceStatus.battery", { percent: device.batteryPercent })}
        />
      )}
    </Box>
  );
}

function ConnectedDevices({
  rows,
  onSelectRow,
}: Readonly<{ rows: ReadonlyArray<DeviceStatusRow>; onSelectRow: (key: string) => void }>) {
  const { t } = useTranslation();
  if (rows.length === 0) {
    return (
      <Text typography="body2" lx={{ color: "muted", paddingVertical: "s8" }}>
        {t("deviceStatus.none")}
      </Text>
    );
  }
  const activeKey = rows.find(row => row.isActive)?.key;
  return (
    <SelectList
      items={rows.map(row => ({ value: row.key, label: row.name }))}
      value={activeKey}
      onValueChange={key => {
        if (key && key !== activeKey) onSelectRow(key);
      }}
    >
      <SelectListContent
        lx={{ marginHorizontal: "-s8" }}
        renderItem={item => {
          const row = rows.find(({ key }) => key === item.value);
          if (!row) return null;
          return (
            <SelectListItem
              key={row.key}
              value={row.key}
              testID={`device-status-connected-${row.key}`}
            >
              <SelectListItemLeading>
                <Spot size={40} icon={GLYPHS[row.glyph]} />
              </SelectListItemLeading>
              <SelectListItemContent>
                <SelectListItemText>{row.name}</SelectListItemText>
                <SelectListItemDescription>
                  {t(row.isActive ? "deviceStatus.active" : "deviceStatus.connected")}
                </SelectListItemDescription>
              </SelectListItemContent>
            </SelectListItem>
          );
        }}
      />
    </SelectList>
  );
}

function PickerRows({
  rows,
  onSelectRow,
}: Readonly<{ rows: ReadonlyArray<DeviceStatusRow>; onSelectRow: (key: string) => void }>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ marginHorizontal: "-s8" }}>
      {rows.map(row => (
        <ListItem
          key={row.key}
          onPress={() => onSelectRow(row.key)}
          testID={`device-status-${row.status}-${row.key}`}
        >
          <ListItemLeading>
            <Spot size={48} icon={GLYPHS[row.glyph]} />
            <ListItemContent>
              <ListItemTitle typography="body2SemiBold">{row.name}</ListItemTitle>
            </ListItemContent>
          </ListItemLeading>
          <ListItemTrailing>
            <Tag
              size="md"
              appearance={row.status === "available" ? "accent-subtle" : "gray"}
              label={t(`deviceStatus.rowStatus.${row.status}`)}
            />
          </ListItemTrailing>
        </ListItem>
      ))}
    </Box>
  );
}

function ConnectionStep({
  connection,
}: Readonly<{ connection: Exclude<DeviceStatusConnection, { type: "idle" }> }>) {
  const { t } = useTranslation();
  if (connection.type === "failed") {
    return (
      <Box lx={{ gap: "s16", paddingVertical: "s24" }}>
        <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {t("deviceStatus.failed.title", { deviceName: connection.deviceName })}
        </Text>
        <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
          {t("deviceStatus.failed.description")}
        </Text>
        <Button appearance="base" size="lg" isFull onPress={connection.retry}>
          {t("deviceStatus.failed.retry")}
        </Button>
        <Button appearance="gray" size="lg" isFull onPress={connection.cancel}>
          {t("deviceStatus.cancel")}
        </Button>
      </Box>
    );
  }
  return (
    <Box lx={{ alignItems: "center", gap: "s16", paddingVertical: "s32" }}>
      <Spinner size={32} color="base" />
      <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
        {t("deviceStatus.connecting.title", { deviceName: connection.deviceName })}
      </Text>
      <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
        {t(
          connection.isSearching
            ? "deviceStatus.connecting.searching"
            : "deviceStatus.connecting.unlock",
        )}
      </Text>
      <Button appearance="gray" size="lg" isFull onPress={connection.cancel}>
        {t("deviceStatus.cancel")}
      </Button>
    </Box>
  );
}

export function DeviceStatusView({
  activeDevice,
  verdict,
  pulseKey,
  isOpen,
  connectedRows,
  availableRows,
  knownRows,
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
                <TopRow device={activeDevice} verdict={verdict} onReconnect={onReconnect} />
                <Facts device={activeDevice} />
                <SectionTitle>{t("deviceStatus.sections.connected")}</SectionTitle>
                <ConnectedDevices rows={connectedRows} onSelectRow={onSelectRow} />
                {availableRows.length > 0 ? (
                  <>
                    <SectionTitle>{t("deviceStatus.sections.available")}</SectionTitle>
                    <PickerRows rows={availableRows} onSelectRow={onSelectRow} />
                  </>
                ) : null}
                {knownRows.length > 0 ? (
                  <>
                    <SectionTitle>{t("deviceStatus.sections.known")}</SectionTitle>
                    <PickerRows rows={knownRows} onSelectRow={onSelectRow} />
                  </>
                ) : null}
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
              <ConnectionStep connection={connection} />
            )}
          </Box>
        </BottomSheetScrollView>
      </BottomSheet>
    </>
  );
}
