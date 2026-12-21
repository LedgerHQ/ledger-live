import React from "react";
import { Avatar, Box, Pressable } from "@ledgerhq/lumen-ui-rnative";
import type { AvatarOptionProps } from "./AvatarOption.types";

const TOUCH_TARGET_SLOP = { top: 4, bottom: 4, left: 4, right: 4 };

export function AvatarOption({
  url,
  label,
  isSelected,
  size,
  onSelect,
  testID,
}: AvatarOptionProps) {
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityLabel={label}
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
        <Avatar size={size} src={url} />
      </Box>
    </Pressable>
  );
}
