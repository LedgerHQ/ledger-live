import React, { memo, useCallback } from "react";
import { App } from "@ledgerhq/types-live";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { useTranslation } from "~/context/Locale";
import QueuedDrawer from "~/components/QueuedDrawer";

type Props = {
  /** Community app the user asked to install; the drawer is closed when null. */
  app: App | null;
  onInstall: () => void;
  onClose: () => void;
};

const COMMUNITY_DISCLAIMER_PAGE = "Community app disclaimer";

/** Legal disclaimer shown before installing a community app. Closing it cancels the install. */
function CommunityAppInstallDrawer({ app, onInstall, onClose }: Props) {
  const { t } = useTranslation();

  const onInstallPress = useCallback(() => {
    track("button_clicked", {
      button: "Install app",
      page: COMMUNITY_DISCLAIMER_PAGE,
      appName: app?.name,
      appVersion: app?.version,
    });
    onInstall();
  }, [app, onInstall]);

  return (
    <QueuedDrawer isRequestingToBeOpened={!!app} onClose={onClose}>
      {app ? <TrackScreen category={COMMUNITY_DISCLAIMER_PAGE} /> : null}
      <Box testID="manager-community-install-disclaimer">
        <Text typography="heading3SemiBold" lx={{ color: "base", marginBottom: "s16" }}>
          {t("AppAction.communityInstall.title")}
        </Text>
        <Text typography="body2" lx={{ color: "muted", marginBottom: "s16" }}>
          {t("AppAction.communityInstall.availability")}
        </Text>
        <Text typography="body2" lx={{ color: "muted", marginBottom: "s40" }}>
          {t("AppAction.communityInstall.liability")}
        </Text>
        <Box lx={{ gap: "s16" }}>
          <Button
            appearance="base"
            size="lg"
            isFull
            onPress={onInstallPress}
            testID="community-install-confirm"
          >
            {t("AppAction.communityInstall.install")}
          </Button>
          <Button
            appearance="gray"
            size="lg"
            isFull
            onPress={onClose}
            testID="community-install-cancel"
          >
            {t("common.cancel")}
          </Button>
        </Box>
      </Box>
    </QueuedDrawer>
  );
}

export default memo(CommunityAppInstallDrawer);
