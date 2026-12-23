import React from "react";
import { Avatar, useResolveAvatarColor } from "@ledgerhq/lumen-ui-rnative";
import { getDefaultAvatarUrl, MyAvatar } from "@features/platform-avatar";
import { getContactAvatarInitials } from "../../utils/getContactAvatarInitials";
import { useContactDisplayName } from "../../hooks/useContactDisplayName";
import type { ContactAvatarProps } from "./ContactAvatar.types";

export function ContactAvatar({
  contactId,
  name,
  isMe,
  meAvatarUrl,
  size = "sm",
  testID,
}: ContactAvatarProps): React.JSX.Element {
  const resolvedTestID = testID ?? `contacts-avatar-${contactId}`;
  const avatarFallbackColor = useResolveAvatarColor(contactId);
  const getDisplayName = useContactDisplayName();

  if (isMe) {
    return (
      <MyAvatar
        url={meAvatarUrl ?? getDefaultAvatarUrl()}
        label={getDisplayName({ name, isMe })}
        size={size}
        appearance="thin"
        testID={resolvedTestID}
      />
    );
  }

  return (
    <Avatar
      testID={resolvedTestID}
      size={size}
      alt={name}
      fallbackText={getContactAvatarInitials(name)}
      fallbackColor={avatarFallbackColor}
    />
  );
}
