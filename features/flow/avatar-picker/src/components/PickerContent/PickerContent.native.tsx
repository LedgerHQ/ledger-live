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
import { AvatarOption } from "../AvatarOption/AvatarOption";
import { CatalogueStatus } from "../CatalogueStatus/CatalogueStatus";
import type { PickerContentProps } from "./PickerContent.types";

const SHEET_BOTTOM_SPACE = 24;
const CAPTION_TO_FOOTER_BUTTON = 16;
const FOOTER_PADDING_TOP = 12;

type IconGridProps = Pick<PickerContentProps, "iconRows" | "iconsGroupLabel"> &
  Readonly<{ selectedIcon: AvatarIconId }>;

const IconGrid = memo(function IconGrid({
  iconRows,
  iconsGroupLabel,
  selectedIcon,
}: IconGridProps) {
  return (
    <Box
      lx={{ gap: "s24", alignSelf: "stretch", padding: "s12" }}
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
        paddingHorizontal: "s12",
        paddingVertical: "s10",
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
      alwaysBounceVertical={false}
      style={{ paddingHorizontal: 0 }}
      contentContainerStyle={{
        paddingBottom:
          footerInset > 0
            ? footerInset + CAPTION_TO_FOOTER_BUTTON - FOOTER_PADDING_TOP
            : SHEET_BOTTOM_SPACE,
      }}
    >
      <BottomSheetHeader sticky density="compact" title={title} />
      <Box lx={{ alignItems: "center", gap: "s24", paddingHorizontal: "s16", paddingTop: "s4" }}>
        <Avatar
          size="xl"
          src={previewUrl}
          accessibilityLabel={previewAlt}
          testID="avatar-picker-preview"
        />
        {catalogueStatus.status === "ready" ? (
          <Box lx={{ gap: "s8", alignSelf: "stretch" }}>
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
          </Box>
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
