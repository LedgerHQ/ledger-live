import React from "react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarButton, DotIndicator, getDotIndicatorProps } from "@ledgerhq/lumen-ui-react";
import { PenEdit } from "@ledgerhq/lumen-ui-react/symbols";
import { UserAvatarViewProps } from "./types";

export function UserAvatarView({
  avatarUrl,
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
      src={avatarUrl}
      alt={ariaLabel}
      data-testid="my-wallet-avatar"
      appearance="thick"
      {...buttonProps}
    />
  ) : (
    <Avatar size={size} src={avatarUrl} aria-label={ariaLabel} data-testid="my-wallet-avatar" />
  );

  const notified = showNotification ? (
    <DotIndicator {...dotIndicatorProps}>{avatar}</DotIndicator>
  ) : (
    avatar
  );

  if (!showEditBadge) return notified;

  return (
    <div className="relative inline-flex">
      {notified}
      <span
        aria-hidden
        data-testid="user-avatar-edit-badge"
        className="pointer-events-none absolute right-0 bottom-0 flex size-24 items-center justify-center rounded-full bg-muted text-base"
      >
        <PenEdit size={16} />
      </span>
    </div>
  );
}
