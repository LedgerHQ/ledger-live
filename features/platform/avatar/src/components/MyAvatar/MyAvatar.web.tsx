import React from "react";
import { Avatar, AvatarButton } from "@ledgerhq/lumen-ui-react";
import type { MyAvatarProps } from "./MyAvatar.types";

export function MyAvatar({
  url,
  label,
  size = "sm",
  appearance,
  onActivate,
  ariaHidden = false,
  testID,
}: MyAvatarProps): React.JSX.Element {
  const accessibilityProps = ariaHidden
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": label };

  if (onActivate) {
    return (
      <AvatarButton
        size={size}
        appearance={appearance}
        src={url}
        alt={label}
        onClick={onActivate}
        data-testid={testID}
      />
    );
  }

  return (
    <Avatar
      size={size}
      appearance={appearance}
      src={url}
      alt={label}
      data-testid={testID}
      {...accessibilityProps}
    />
  );
}
