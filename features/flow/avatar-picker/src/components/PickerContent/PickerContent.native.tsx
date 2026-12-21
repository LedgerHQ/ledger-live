import React from "react";
import {
  Avatar,
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetFooterInset } from "@shared/ui-queued-bottom-sheet";
import type { AvatarPickerViewProps } from "../../AvatarPickerView.types";
import { AvatarOption } from "../AvatarOption/AvatarOption";
import { CatalogueStatus } from "../CatalogueStatus/CatalogueStatus";

const SHEET_BOTTOM_SPACE = 24;

type PickerContentProps = Omit<
  AvatarPickerViewProps,
  "isOpen" | "applyLabel" | "onClose" | "onApply"
>;

export function PickerContent({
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
}: PickerContentProps) {
  const footerInset = useBottomSheetFooterInset();

  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: footerInset > 0 ? footerInset : SHEET_BOTTOM_SPACE }}
    >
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
                      onSelect={() => onSelectIcon(icon.id)}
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
                  onSelect={() => onSelectColor(color.id)}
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
    </BottomSheetScrollView>
  );
}
