import React from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import {
  Avatar,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  Spinner,
} from "@ledgerhq/lumen-ui-react";
import { TrackScreen } from "@shared/analytics-react";
import { AVATAR_SELECTION_PAGE } from "./constants";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

type OptionProps = Readonly<{
  url: string;
  label: string;
  isSelected: boolean;
  size: "sm" | "md";
  onSelect: () => void;
  testId: string;
}>;

function AvatarOption({ url, label, isSelected, size, onSelect, testId }: OptionProps) {
  const ring = isSelected
    ? "border-2 border-active p-2"
    : "border-2 border-transparent p-2 hover:border-muted-subtle";

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onSelect}
      data-testid={testId}
      className={cn("cursor-pointer rounded-full focus-visible:border-focus", ring)}
    >
      <Avatar size={size} src={url} alt="" aria-hidden />
    </button>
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
      <output
        aria-busy="true"
        aria-label={loadingLabel}
        className="flex justify-center self-stretch"
        data-testid="avatar-picker-spinner"
      >
        <Spinner size={32} />
      </output>
    );
  }

  return (
    <div className="flex flex-col items-center gap-16 self-stretch">
      <p className="text-center body-2 text-muted" data-testid="avatar-picker-status">
        {errorLabel}
      </p>
      <Button appearance="gray" size="md" onClick={onRetry} data-testid="avatar-picker-retry">
        {retryLabel}
      </Button>
    </div>
  );
}

export function AvatarPickerView({
  isOpen,
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  title,
  caption,
  applyLabel,
  previewUrl,
  previewAlt,
  iconsGroupLabel,
  colorsGroupLabel,
  iconRows,
  colors,
  onClose,
  onSelectIcon,
  onSelectColor,
  onApply,
  onRetry,
}: AvatarPickerViewProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent data-testid="avatar-picker-dialog">
        <TrackScreen name={AVATAR_SELECTION_PAGE} />
        <DialogHeader density="compact" title={title} onClose={onClose} />
        <DialogBody className="flex flex-col items-center gap-24 px-24 pb-24">
          <Avatar size="xl" src={previewUrl} alt={previewAlt} data-testid="avatar-picker-preview" />
          {status === "ready" ? (
            <>
              <fieldset
                aria-label={iconsGroupLabel}
                className="flex min-w-0 flex-col gap-16 self-stretch"
              >
                {iconRows.map(row => (
                  <div
                    key={row.map(icon => icon.id).join("-")}
                    className="flex flex-row justify-between"
                  >
                    {row.map(icon => (
                      <AvatarOption
                        key={icon.id}
                        url={icon.url}
                        label={icon.label}
                        isSelected={icon.isSelected}
                        size="md"
                        onSelect={() => onSelectIcon(icon.id)}
                        testId={`avatar-picker-icon-${icon.id}`}
                      />
                    ))}
                  </div>
                ))}
              </fieldset>
              <fieldset
                aria-label={colorsGroupLabel}
                className="flex min-w-0 flex-row items-center justify-between self-stretch rounded-full bg-muted px-16 py-8"
              >
                {colors.map(color => (
                  <AvatarOption
                    key={color.id}
                    url={color.url}
                    label={color.label}
                    isSelected={color.isSelected}
                    size="sm"
                    onSelect={() => onSelectColor(color.id)}
                    testId={`avatar-picker-color-${color.id}`}
                  />
                ))}
              </fieldset>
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
          <Button
            appearance="base"
            size="lg"
            isFull
            disabled={status !== "ready"}
            onClick={onApply}
            data-testid="avatar-picker-apply"
          >
            {applyLabel}
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
