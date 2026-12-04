import React, { memo } from "react";
import { App } from "@ledgerhq/types-live";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "~/context/Locale";
import QueuedDrawer from "~/components/QueuedDrawer";

type Props = {
  /** Community app the user asked to install; the drawer is closed when null. */
  app: App | null;
  onInstall: () => void;
  onClose: () => void;
};

/** Legal disclaimer shown before installing a community app. Closing it cancels the install. */
function CommunityAppInstallDrawer({ app, onInstall, onClose }: Props) {
  const { t } = useTranslation();

  return (
    <QueuedDrawer isRequestingToBeOpened={!!app} onClose={onClose}>
      <Box testID="manager-community-install-disclaimer">
        <Text typography="heading3SemiBold" lx={{ color: "base", marginBottom: "s16" }}>
          {t("AppAction.communityInstall.title")}
        </Text>
        <Text typography="body2" lx={{ color: "muted", marginBottom: "s16" }}>
          {t("AppAction.communityInstall.availability")}
        </Text>
        <Text typography="body2" lx={{ color: "muted", marginBottom: "s32" }}>
          {t("AppAction.communityInstall.liability")}
        </Text>
        <Box lx={{ gap: "s8" }}>
          <Button
            appearance="base"
            size="lg"
            isFull
            onPress={onInstall}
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
            {t("AppAction.communityInstall.dontInstall")}
          </Button>
        </Box>
      </Box>
    </QueuedDrawer>
  );
}

export default memo(CommunityAppInstallDrawer);
