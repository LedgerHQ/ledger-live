import React from "react";
import { Box, DotIndicator, getDotIndicatorProps } from "@ledgerhq/lumen-ui-rnative";
import { PenEdit } from "@ledgerhq/lumen-ui-rnative/symbols";
import { MyAvatar } from "@features/platform-avatar";
import type { UserAvatarViewProps } from "./types";

export function UserAvatarView({
  avatarUrl,
  size = "lg",
  showNotification,
  showEditBadge = false,
  onPress,
  testID = "my-wallet-avatar",
  accessibilityLabel = "My wallet avatar",
}: UserAvatarViewProps) {
  const dotIndicatorProps = getDotIndicatorProps("avatar", size);

  const avatar = (
    <MyAvatar
      url={avatarUrl}
      label={accessibilityLabel}
      size={size}
      appearance={onPress ? "thick" : undefined}
      onActivate={onPress}
      testID={testID}
    />
  );

  const notified = showNotification ? (
    <DotIndicator {...dotIndicatorProps}>{avatar}</DotIndicator>
  ) : (
    avatar
  );

  if (!showEditBadge) return notified;

  return (
    <Box>
      {notified}
      <Box
        pointerEvents="none"
        testID="user-avatar-edit-badge"
        lx={{
          position: "absolute",
          bottom: "s0",
          right: "s0",
          width: "s24",
          height: "s24",
          borderRadius: "full",
          backgroundColor: "muted",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <PenEdit size={16} />
      </Box>
    </Box>
  );
}
