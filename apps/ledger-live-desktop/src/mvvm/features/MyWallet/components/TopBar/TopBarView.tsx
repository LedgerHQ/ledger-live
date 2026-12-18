import React from "react";
import { TopBarActionButton } from "LLD/components/TopBar/components/TopBarActionButton";
import type { MyWalletTopBarViewProps } from "./types";
import { UserAvatar } from "../UserAvatar";

const TopBarView = ({
  settingsAction,
  notificationAction,
  avatarAction,
}: MyWalletTopBarViewProps) => (
  <div className="flex justify-between items-center">
    {avatarAction ? (
      <UserAvatar
        showNotification={false}
        size="md"
        interactive
        showEditBadge
        aria-label={avatarAction.label}
        onClick={avatarAction.onClick}
      />
    ) : (
      <UserAvatar showNotification={false} size="md" />
    )}

    <div className="flex gap-16">
      <TopBarActionButton {...notificationAction} />
      <TopBarActionButton {...settingsAction} />
    </div>
  </div>
);

export default TopBarView;
