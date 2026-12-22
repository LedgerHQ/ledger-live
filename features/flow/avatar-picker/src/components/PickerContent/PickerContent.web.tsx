import React, { memo } from "react";
import { Avatar } from "@ledgerhq/lumen-ui-react";
import type { AvatarColorId, AvatarIconId } from "@domain/entity-avatar";
import { AvatarOption } from "../AvatarOption/AvatarOption";
import {
  ColorSwatchesFrame,
  IconGridFrame,
  IconRowFrame,
  OptionsFrame,
} from "../CatalogueFrames/CatalogueFrames";
import { CatalogueStatus } from "../CatalogueStatus/CatalogueStatus";
import type { PickerContentProps } from "./PickerContent.types";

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
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  caption,
  previewUrl,
  previewAlt,
  iconsGroupLabel,
  colorsGroupLabel,
  iconRows,
  colors,
  selected,
  onRetry,
}: PickerContentProps) {
  return (
    <div className="flex flex-col items-center gap-24">
      <Avatar size="xl" src={previewUrl} alt={previewAlt} data-testid="avatar-picker-preview" />
      {status === "ready" ? (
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
        <CatalogueStatus
          status={status}
          loadingLabel={loadingLabel}
          errorLabel={errorLabel}
          retryLabel={retryLabel}
          onRetry={onRetry}
        />
      )}
      {status !== "error" && <p className="text-center body-3 text-muted">{caption}</p>}
    </div>
  );
}
