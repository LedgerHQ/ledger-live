import React from "react";
import { Box, DotIndicator, getDotIndicatorProps } from "@ledgerhq/lumen-ui-rnative";
import { PenEdit } from "@ledgerhq/lumen-ui-rnative/symbols";
import { MyAvatar } from "@features/platform-avatar";
import type { UserAvatarViewProps } from "./types";

export function UserAvatarView({
  url,
  label,
  size,
  showNotification,
  showEditBadge,
  onPress,
  testID,
}: UserAvatarViewProps) {
  const dotIndicatorProps = getDotIndicatorProps("avatar", size);

  const avatar = (
    <MyAvatar
      url={url}
      label={label}
      size={size}
      appearance={onPress ? "thick" : undefined}
      onActivate={onPress}
      testID={testID}
    />
  );

  const avatarWithBadge = showEditBadge ? (
    <Box lx={{ position: "relative" }}>
      {avatar}
      <Box
        testID="user-avatar-edit-badge"
        pointerEvents="none"
        lx={{
          position: "absolute",
          right: "s0",
          bottom: "s0",
          width: "s24",
          height: "s24",
          borderRadius: "full",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "surface",
        }}
      >
        <PenEdit size={16} color="base" />
      </Box>
    </Box>
  ) : (
    avatar
  );

  return showNotification ? (
    <DotIndicator {...dotIndicatorProps}>{avatarWithBadge}</DotIndicator>
  ) : (
    avatarWithBadge
  );
}
