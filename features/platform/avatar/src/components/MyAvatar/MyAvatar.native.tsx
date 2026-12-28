import React from "react";
import { Avatar, AvatarButton } from "@ledgerhq/lumen-ui-rnative";
import type { MyAvatarProps } from "./MyAvatar.types";

export function MyAvatar({
  url,
  label,
  size = "sm",
  appearance,
  onActivate,
  testID,
}: MyAvatarProps): React.JSX.Element {
  if (onActivate) {
    return (
      <AvatarButton
        size={size}
        appearance={appearance}
        src={url}
        alt={label}
        accessibilityLabel={label}
        onPress={onActivate}
        testID={testID}
      />
    );
  }

  return <Avatar size={size} appearance={appearance} src={url} alt={label} testID={testID} />;
}
