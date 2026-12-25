import React from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { Avatar, Skeleton } from "@ledgerhq/lumen-ui-react";
import type { AvatarOptionProps } from "./AvatarOption.types";

const SPACE_AROUND_AVATAR = { md: "p-[3px]", sm: "p-2" } as const;
const AVATAR_SIZE = { md: "size-48", sm: "size-40" } as const;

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
        SPACE_AROUND_AVATAR[size],
        isSelected ? "border-active" : "border-transparent hover:border-muted-subtle",
      )}
    >
      <Avatar size={size} src={url} alt="" aria-hidden />
    </button>
  );
});

export function AvatarOptionPlaceholder({ size }: Readonly<{ size: AvatarOptionProps["size"] }>) {
  return (
    <div
      className={cn("rounded-full border-2 border-transparent", SPACE_AROUND_AVATAR[size])}
      data-testid="avatar-picker-placeholder"
    >
      <Skeleton className={cn(AVATAR_SIZE[size], "rounded-full")} />
    </div>
  );
}
