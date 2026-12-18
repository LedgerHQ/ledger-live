import React from "react";
import {
  Avatar,
  BottomSheetHeader,
  BottomSheetView,
  Box,
  Button,
  Pressable,
  Spinner,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import { QueuedBottomSheet, useBottomSheetFooterInset } from "@shared/ui-queued-bottom-sheet";
import { AVATAR_SELECTION_PAGE } from "./constants";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

const SHEET_BOTTOM_SPACE = 24;
const TOUCH_TARGET_SLOP = { top: 4, bottom: 4, left: 4, right: 4 };

type OptionProps = Readonly<{
  url: string;
  label: string;
  isSelected: boolean;
  size: "sm" | "md";
  onPress: () => void;
  testID: string;
}>;

function AvatarOption({ url, label, isSelected, size, onPress, testID }: OptionProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
      hitSlop={TOUCH_TARGET_SLOP}
      testID={testID}
    >
      <Box
        lx={
          isSelected
            ? { borderWidth: "s2", borderColor: "active", borderRadius: "full", padding: "s2" }
            : { borderRadius: "full", padding: "s4" }
        }
      >
        <Avatar size={size} src={url} />
      </Box>
    </Pressable>
  );
}

type CatalogueStatusProps = Pick<
  AvatarPickerViewProps,
  "status" | "loadingLabel" | "errorLabel" | "retryLabel" | "onRetry"
>;

function CatalogueStatus({
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  onRetry,
}: CatalogueStatusProps) {
  if (status === "loading") {
    return (
      <Box
        lx={{ alignItems: "center", alignSelf: "stretch" }}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={loadingLabel}
        accessibilityState={{ busy: true }}
        testID="avatar-picker-spinner"
      >
        <Spinner size={32} />
      </Box>
    );
  }

  return (
    <Box lx={{ alignItems: "center", gap: "s16", alignSelf: "stretch" }}>
      <Text
        typography="body2"
        lx={{ color: "muted", textAlign: "center" }}
        testID="avatar-picker-status"
      >
        {errorLabel}
      </Text>
      <Button appearance="gray" size="md" onPress={onRetry} testID="avatar-picker-retry">
        {retryLabel}
      </Button>
    </Box>
  );
}

function PickerContent({
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  title,
  caption,
  previewUrl,
  previewAlt,
  iconsGroupLabel,
  colorsGroupLabel,
  iconRows,
  colors,
  onSelectIcon,
  onSelectColor,
  onRetry,
}: Omit<AvatarPickerViewProps, "isOpen" | "applyLabel" | "onClose" | "onApply">) {
  const footerInset = useBottomSheetFooterInset();

  return (
    <BottomSheetView style={{ paddingBottom: footerInset > 0 ? footerInset : SHEET_BOTTOM_SPACE }}>
      <BottomSheetHeader density="compact" title={title} />
      <Box lx={{ alignItems: "center", gap: "s24", paddingHorizontal: "s16", paddingTop: "s8" }}>
        <Avatar
          size="xl"
          src={previewUrl}
          accessibilityLabel={previewAlt}
          testID="avatar-picker-preview"
        />
        {status === "ready" ? (
          <>
            <Box
              lx={{ gap: "s16", alignSelf: "stretch" }}
              accessibilityLabel={iconsGroupLabel}
              testID="avatar-picker-icons"
            >
              {iconRows.map(row => (
                <Box
                  key={row.map(icon => icon.id).join("-")}
                  lx={{ flexDirection: "row", justifyContent: "space-between" }}
                >
                  {row.map(icon => (
                    <AvatarOption
                      key={icon.id}
                      url={icon.url}
                      label={icon.label}
                      isSelected={icon.isSelected}
                      size="md"
                      onPress={() => onSelectIcon(icon.id)}
                      testID={`avatar-picker-icon-${icon.id}`}
                    />
                  ))}
                </Box>
              ))}
            </Box>
            <Box
              lx={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                alignSelf: "stretch",
                paddingHorizontal: "s16",
                paddingVertical: "s8",
                borderRadius: "full",
                backgroundColor: "muted",
              }}
              accessibilityLabel={colorsGroupLabel}
              testID="avatar-picker-colors"
            >
              {colors.map(color => (
                <AvatarOption
                  key={color.id}
                  url={color.url}
                  label={color.label}
                  isSelected={color.isSelected}
                  size="sm"
                  onPress={() => onSelectColor(color.id)}
                  testID={`avatar-picker-color-${color.id}`}
                />
              ))}
            </Box>
          </>
        ) : (
          <CatalogueStatus
            status={status}
            loadingLabel={loadingLabel}
            errorLabel={errorLabel}
            retryLabel={retryLabel}
            onRetry={onRetry}
          />
        )}
        <Text typography="body3" lx={{ color: "muted", textAlign: "center" }}>
          {caption}
        </Text>
      </Box>
    </BottomSheetView>
  );
}

export function AvatarPickerView({
  isOpen,
  applyLabel,
  onClose,
  onApply,
  ...content
}: AvatarPickerViewProps) {
  const isReady = content.status === "ready";

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      enableDynamicSizing
      enablePanDownToClose
      footer={
        <Button
          appearance="base"
          size="lg"
          isFull
          disabled={!isReady}
          onPress={onApply}
          testID="avatar-picker-apply"
        >
          {applyLabel}
        </Button>
      }
      testID="avatar-picker-sheet"
    >
      {isOpen && <TrackScreen name={AVATAR_SELECTION_PAGE} />}
      <PickerContent {...content} />
    </QueuedBottomSheet>
  );
}
