import React, { memo } from "react";
import {
  Avatar,
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import type { AvatarColorId, AvatarIconId } from "@domain/entity-avatar";
import { useBottomSheetFooterInset } from "@shared/ui-queued-bottom-sheet";
import type { AvatarPickerViewProps } from "../../AvatarPickerView.types";
import { AvatarOption } from "../AvatarOption/AvatarOption";
import { CatalogueStatus } from "../CatalogueStatus/CatalogueStatus";

const SHEET_BOTTOM_SPACE = 24;

type PickerContentProps = Omit<
  AvatarPickerViewProps,
  "isOpen" | "applyLabel" | "onClose" | "onApply"
>;

type IconGridProps = Pick<PickerContentProps, "iconRows" | "iconsGroupLabel"> &
  Readonly<{ selectedIcon: AvatarIconId }>;

const IconGrid = memo(function IconGrid({
  iconRows,
  iconsGroupLabel,
  selectedIcon,
}: IconGridProps) {
  return (
    <Box
      lx={{ gap: "s16", alignSelf: "stretch" }}
      accessibilityLabel={iconsGroupLabel}
      testID="avatar-picker-icons"
    >
      {iconRows.map(row => (
        <Box key={row[0].id} lx={{ flexDirection: "row", justifyContent: "space-between" }}>
          {row.map(icon => (
            <AvatarOption
              key={icon.id}
              {...icon}
              isSelected={icon.id === selectedIcon}
              size="md"
              testID={`avatar-picker-icon-${icon.id}`}
            />
          ))}
        </Box>
      ))}
    </Box>
  );
});

type ColorSwatchesProps = Pick<PickerContentProps, "colors" | "colorsGroupLabel"> &
  Readonly<{ selectedColor: AvatarColorId }>;

const ColorSwatches = memo(function ColorSwatches({
  colors,
  colorsGroupLabel,
  selectedColor,
}: ColorSwatchesProps) {
  return (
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
          {...color}
          isSelected={color.id === selectedColor}
          size="sm"
          testID={`avatar-picker-color-${color.id}`}
        />
      ))}
    </Box>
  );
});

export function PickerContent({
  title,
  caption,
  previewUrl,
  previewAlt,
  iconsGroupLabel,
  colorsGroupLabel,
  iconRows,
  colors,
  selected,
  ...catalogueStatus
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
        {catalogueStatus.status === "ready" ? (
          <>
            <IconGrid
              iconRows={iconRows}
              iconsGroupLabel={iconsGroupLabel}
              selectedIcon={selected.icon}
            />
            <ColorSwatches
              colors={colors}
              colorsGroupLabel={colorsGroupLabel}
              selectedColor={selected.color}
            />
          </>
        ) : (
          <CatalogueStatus {...catalogueStatus} />
        )}
        <Text typography="body3" lx={{ color: "muted", textAlign: "center" }}>
          {caption}
        </Text>
      </Box>
    </BottomSheetScrollView>
  );
}
