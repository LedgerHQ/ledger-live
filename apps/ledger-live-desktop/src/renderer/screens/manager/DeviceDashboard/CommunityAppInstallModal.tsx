import React, { memo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@ledgerhq/lumen-ui-react";
import { App } from "@ledgerhq/types-live";
import { Action } from "@ledgerhq/live-common/apps/types";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";

type Props = {
  /** Community app the user asked to install; the modal is closed when undefined. */
  app?: App;
  dispatch: (a: Action) => void;
  onClose: () => void;
};

const COMMUNITY_DISCLAIMER_PAGE = "Community app disclaimer";

/** Legal disclaimer shown before installing a community app. Closing it cancels the install. */
const CommunityAppInstallModal = ({ app, dispatch, onClose }: Props) => {
  const { t } = useTranslation();

  const onConfirm = useCallback(() => {
    if (app) {
      track("button_clicked", {
        button: "Install app",
        page: COMMUNITY_DISCLAIMER_PAGE,
        appName: app.name,
        appVersion: app.version,
      });
      dispatch({ type: "install", name: app.name });
    }
    onClose();
  }, [app, dispatch, onClose]);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) onClose();
    },
    [onClose],
  );

  if (!app) return null;

  return (
    <Dialog open onOpenChange={onOpenChange} height="fit">
      <DialogContent aria-describedby={undefined}>
        <TrackScreen category={COMMUNITY_DISCLAIMER_PAGE} />
        <DialogHeader
          density="expanded"
          title={t("manager.apps.communityInstall.title")}
          onClose={onClose}
        />
        <DialogBody>
          <div className="flex flex-col gap-20" data-testid="manager-community-install-disclaimer">
            <p className="body-2 text-muted">
              {t("manager.applist.communityDisclaimer.availability")}
            </p>
            <p className="body-2 text-muted">
              {t("manager.applist.communityDisclaimer.liability")}
            </p>
          </div>
        </DialogBody>
        <DialogFooter className="flex-col gap-16 pt-40">
          <Button
            appearance="base"
            size="lg"
            isFull
            onClick={onConfirm}
            data-testid="community-install-confirm"
          >
            {t("manager.apps.communityInstall.confirm")}
          </Button>
          <Button
            appearance="gray"
            size="lg"
            isFull
            onClick={onClose}
            data-testid="community-install-cancel"
          >
            {t("common.cancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default memo<Props>(CommunityAppInstallModal);
