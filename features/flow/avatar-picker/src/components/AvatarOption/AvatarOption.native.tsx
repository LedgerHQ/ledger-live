import React from "react";
import { Avatar, Box, Pressable, Skeleton } from "@ledgerhq/lumen-ui-rnative";
import type { AvatarOptionProps } from "./AvatarOption.types";

const TOUCH_TARGET_SLOP = { top: 4, bottom: 4, left: 4, right: 4 };
const MARGIN_BY_SIZE = { md: "s1", sm: "s0" } as const;
const CIRCLE = { borderRadius: 999 } as const;
const AVATAR_SIZE = { md: "s48", sm: "s40" } as const;

export const AvatarOption = React.memo(function AvatarOption({
  url,
  id,
  isSelected,
  size,
  onSelect,
  testID,
}: AvatarOptionProps) {
  return (
    <Pressable
      accessible
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityLabel={id}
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
        <Avatar size={size} src={url} lx={{ margin: MARGIN_BY_SIZE[size] }} />
      </Box>
    </Pressable>
  );
});

export function AvatarOptionPlaceholder({ size }: Readonly<{ size: AvatarOptionProps["size"] }>) {
  return (
    <Box lx={{ padding: "s4" }} testID="avatar-picker-placeholder">
      <Skeleton
        lx={{
          width: AVATAR_SIZE[size],
          height: AVATAR_SIZE[size],
          margin: MARGIN_BY_SIZE[size],
        }}
        style={CIRCLE}
      />
    </Box>
  );
}
