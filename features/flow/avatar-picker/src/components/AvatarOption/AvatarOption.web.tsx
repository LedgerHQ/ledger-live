import React from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { Avatar } from "@ledgerhq/lumen-ui-react";
import type { AvatarOptionProps } from "./AvatarOption.types";

export const AvatarOption = React.memo(function AvatarOption({
  url,
  id,
  isSelected,
  size,
  onSelect,
  testID,
}: AvatarOptionProps) {
  return (
    <button
      type="button"
      aria-label={id}
      aria-pressed={isSelected}
      onClick={onSelect}
      data-testid={testID}
      className={cn(
        "cursor-pointer rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        size === "md" ? "p-[3px]" : "p-2",
        isSelected ? "border-active" : "border-transparent hover:border-muted-subtle",
      )}
    >
      <Avatar size={size} src={url} alt="" aria-hidden />
    </button>
  );
});
