import React, { useId } from "react";
import {
  Banner,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Link,
} from "@ledgerhq/lumen-ui-react";
import { Trans, useTranslation } from "@shared/i18n";
import { LedgerOsLogo } from "../../components/LedgerOsLogo/LedgerOsLogo";
import type { WhatsNewScreenViewProps } from "./useWhatsNewScreenViewModel";

export function WhatsNewScreenView({
  name,
  releaseNotes,
  onPressStart,
  onPressBack,
  onPressReleaseNotes,
}: Readonly<WhatsNewScreenViewProps>) {
  const { t } = useTranslation();
  const productNameId = useId();
  const versionId = useId();

  return (
    <Dialog open height="fixed">
      <DialogContent
        aria-labelledby={`${productNameId} ${versionId}`}
        aria-describedby={undefined}
        onEscapeKeyDown={event => {
          event.preventDefault();
          onPressBack();
        }}
        onInteractOutside={event => event.preventDefault()}
        data-testid="os-update-whats-new-screen"
      >
        <DialogHeader onClose={onPressBack} />
        <DialogBody>
          <div className="mb-32 flex flex-col items-center gap-16">
            <LedgerOsLogo />
            <div className="flex flex-col items-center gap-4">
              <span id={productNameId} className="body-3 text-muted">
                <Trans i18nKey="osUpdates.whatsNew.productName" />
              </span>
              <h3 id={versionId} className="heading-4-semi-bold text-base">
                <Trans i18nKey="osUpdates.whatsNew.version" values={{ version: name }} />
              </h3>
            </div>
          </div>
          <Banner appearance="info" description={t("osUpdates.whatsNew.banner")} />
          <h2 className="mt-32 mb-16 heading-3-semi-bold text-base">
            <Trans i18nKey="osUpdates.whatsNew.title" />
          </h2>
          {releaseNotes}
          <div className="mt-16">
            <Link
              appearance="base"
              isExternal
              onClick={onPressReleaseNotes}
              data-testid="os-update-whats-new-release-notes-link"
            >
              <Trans i18nKey="osUpdates.whatsNew.releaseNotes" />
            </Link>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            size="lg"
            appearance="base"
            isFull
            onClick={onPressStart}
            data-testid="os-update-whats-new-start-button"
          >
            <Trans i18nKey="osUpdates.whatsNew.start" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
