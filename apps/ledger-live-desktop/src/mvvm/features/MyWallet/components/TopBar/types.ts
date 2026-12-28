import type { TopBarAction } from "LLD/components/TopBar/types";

export type MyWalletAvatarAction = Readonly<{
  label: string;
  onClick: () => void;
}>;

export type MyWalletTopBarViewProps = {
  settingsAction: TopBarAction;
  notificationAction: TopBarAction;
  /** Set when the avatar opens the avatar picker. */
  avatarAction?: MyWalletAvatarAction;
};
