import React, { memo } from "react";
import { Avatar } from "@ledgerhq/lumen-ui-react";
import type { AvatarColorId, AvatarIconId } from "@domain/entity-avatar";
import { AvatarOption } from "../AvatarOption/AvatarOption";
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
    <fieldset
      aria-label={iconsGroupLabel}
      className="flex min-w-0 flex-col gap-24 self-stretch p-12"
      data-testid="avatar-picker-icons"
    >
      {iconRows.map(row => (
        <div key={row[0].id} className="flex flex-row justify-between">
          {row.map(icon => (
            <AvatarOption
              key={icon.id}
              {...icon}
              isSelected={icon.id === selectedIcon}
              size="md"
              testID={`avatar-picker-icon-${icon.id}`}
            />
          ))}
        </div>
      ))}
    </fieldset>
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
    <fieldset
      aria-label={colorsGroupLabel}
      className="flex min-w-0 flex-row items-center justify-between self-stretch rounded-full bg-muted px-12 py-10"
      data-testid="avatar-picker-colors"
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
    </fieldset>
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
        <>
          <div className="flex flex-col gap-8 self-stretch">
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
          </div>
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
      <p className="text-center body-3 text-muted">{caption}</p>
    </div>
  );
}
