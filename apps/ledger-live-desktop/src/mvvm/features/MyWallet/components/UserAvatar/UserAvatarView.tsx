import React from "react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarButton, DotIndicator, getDotIndicatorProps } from "@ledgerhq/lumen-ui-react";
import { PenEdit } from "@ledgerhq/lumen-ui-react/symbols";
import { MY_WALLET_AVATAR_USER_URL } from "./constants";
import { UserAvatarViewProps } from "./types";

export function UserAvatarView({
  showNotification,
  unseenCount,
  size = "md",
  interactive = false,
  showEditBadge = false,
  ...buttonProps
}: UserAvatarViewProps) {
  const { t } = useTranslation();

  const ariaLabel =
    showNotification && unseenCount > 0
      ? t("myWallet.avatar.labelWithNotifications", { count: unseenCount })
      : t("myWallet.avatar.label");

  const dotIndicatorProps = getDotIndicatorProps("avatar", size);

  const avatar = interactive ? (
    <AvatarButton
      className="flex"
      size={size}
      src={MY_WALLET_AVATAR_USER_URL}
      alt={ariaLabel}
      data-testid="my-wallet-avatar"
      appearance="thick"
      {...buttonProps}
    />
  ) : (
    <Avatar
      size={size}
      src={MY_WALLET_AVATAR_USER_URL}
      aria-label={ariaLabel}
      data-testid="my-wallet-avatar"
    />
  );

  const avatarWithBadge = showEditBadge ? (
    <div className="relative flex">
      {avatar}
      <span
        className="pointer-events-none absolute right-0 bottom-0 flex size-24 items-center justify-center rounded-full bg-muted text-base"
        data-testid="user-avatar-edit-badge"
      >
        <PenEdit size={16} />
      </span>
    </div>
  ) : (
    avatar
  );

  return showNotification ? (
    <DotIndicator {...dotIndicatorProps}>{avatarWithBadge}</DotIndicator>
  ) : (
    avatarWithBadge
  );
}
