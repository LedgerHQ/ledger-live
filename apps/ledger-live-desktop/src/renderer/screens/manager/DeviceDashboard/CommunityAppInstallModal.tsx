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

type Props = {
  /** Community app the user asked to install; the modal is closed when undefined. */
  app?: App;
  dispatch: (a: Action) => void;
  onClose: () => void;
};

/** Legal disclaimer shown before installing a community app. Closing it cancels the install. */
const CommunityAppInstallModal = ({ app, dispatch, onClose }: Props) => {
  const { t } = useTranslation();

  const onConfirm = useCallback(() => {
    if (app) dispatch({ type: "install", name: app.name });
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
      <DialogContent aria-describedby={undefined} className="w-400 bg-base p-0">
        <DialogHeader
          density="compact"
          title={t("manager.apps.communityInstall.title")}
          onClose={onClose}
        />
        <DialogBody className="flex flex-col gap-16 px-24">
          <div className="flex flex-col gap-16" data-testid="manager-community-install-disclaimer">
            <p className="body-2 text-muted">
              {t("manager.applist.communityDisclaimer.availability")}
            </p>
            <p className="body-2 text-muted">{t("manager.applist.communityDisclaimer.liability")}</p>
          </div>
        </DialogBody>
        <DialogFooter className="flex flex-col gap-8 px-24 pb-24">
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
