import React from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Spot,
} from "@ledgerhq/lumen-ui-react";
import { WarningFill } from "@ledgerhq/lumen-ui-react/symbols";
import { TrackScreen } from "@shared/analytics-react";
import type { HardResetViewProps } from "./useHardResetViewModel";

export function HardResetView({
  isDialogOpen,
  isResetting,
  onOpenDialog,
  onCloseDialog,
  onConfirm,
}: HardResetViewProps) {
  const { t } = useTranslation();

  return (
    <>
      <Button appearance="red" size="md" onClick={onOpenDialog}>
        {t("common.reset")}
      </Button>
      <Dialog open={isDialogOpen} onOpenChange={open => (open ? undefined : onCloseDialog())}>
        <DialogContent>
          <TrackScreen category="Modal" name="HardReset" />
          <DialogHeader title={t("settings.hardResetModal.title")} onClose={onCloseDialog} />
          <DialogBody className="flex flex-col items-center gap-24 text-center">
            <Spot appearance="error" icon={WarningFill} size={72} />
            <p className="body-2 text-muted">{t("settings.hardResetModal.desc")}</p>
          </DialogBody>
          <DialogFooter className="gap-8">
            {isResetting ? null : (
              <Button
                appearance="gray"
                size="lg"
                className="flex-1"
                data-testid="modal-cancel-button"
                onClick={onCloseDialog}
              >
                {t("common.cancel")}
              </Button>
            )}
            <Button
              appearance="red"
              size="lg"
              className="flex-1"
              data-testid="modal-confirm-button"
              loading={isResetting}
              disabled={isResetting}
              onClick={onConfirm}
            >
              {t("common.reset")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
