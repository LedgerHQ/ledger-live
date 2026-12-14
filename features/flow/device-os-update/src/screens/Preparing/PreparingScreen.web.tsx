import React from "react";
import { Spinner } from "@ledgerhq/lumen-ui-react";
import { Trans } from "@shared/i18n";
import { useDialogTitleId } from "@shared/ui-info-state/web";

export function PreparingScreen() {
  const titleId = useDialogTitleId();

  return (
    <div
      className="flex flex-col items-center gap-16 py-48 text-center"
      data-testid="os-update-preparing-screen"
    >
      <Spinner size={32} />
      <h3 id={titleId} className="heading-4-semi-bold text-base">
        <Trans i18nKey="osUpdates.preparing.title" />
      </h3>
    </div>
  );
}
