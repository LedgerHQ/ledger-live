import type { TopBarAction } from "LLD/components/TopBar/types";

export type MyWalletTopBarViewProps = {
  settingsAction: TopBarAction;
  notificationAction: TopBarAction;
  avatarAction?: { label: string; onClick: () => void };
};
