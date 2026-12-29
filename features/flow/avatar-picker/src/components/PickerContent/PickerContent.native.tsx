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
import {
  ColorSwatchesFrame,
  IconGridFrame,
  IconRowFrame,
  OptionsFrame,
} from "../CatalogueFrames/CatalogueFrames";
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
    <IconGridFrame label={iconsGroupLabel} testID="avatar-picker-icons">
      {iconRows.map(row => (
        <IconRowFrame key={row[0].id}>
          {row.map(icon => (
            <AvatarOption
              key={icon.id}
              {...icon}
              isSelected={icon.id === selectedIcon}
              size="md"
              testID={`avatar-picker-icon-${icon.id}`}
            />
          ))}
        </IconRowFrame>
      ))}
    </IconGridFrame>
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
    <ColorSwatchesFrame label={colorsGroupLabel} testID="avatar-picker-colors">
      {colors.map(color => (
        <AvatarOption
          key={color.id}
          {...color}
          isSelected={color.id === selectedColor}
          size="sm"
          testID={`avatar-picker-color-${color.id}`}
        />
      ))}
    </ColorSwatchesFrame>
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
          <OptionsFrame>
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
          </OptionsFrame>
        ) : (
          <CatalogueStatus {...catalogueStatus} />
        )}
        {catalogueStatus.status !== "error" && (
          <Text typography="body3" lx={{ color: "muted", textAlign: "center" }}>
            {caption}
          </Text>
        )}
      </Box>
    </BottomSheetScrollView>
  );
}
