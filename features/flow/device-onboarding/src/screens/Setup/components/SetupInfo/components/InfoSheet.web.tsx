import React from "react";
import { Button, DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { setupInfoTestIds } from "../../../../../testIds";
import { FunnelDialog } from "../../../../../components/FunnelDialog/FunnelDialog";
import type { InfoSheetIllustration, InfoSheetProps } from "../types";
import secretRecoveryPhraseImage from "../assets/secret-recovery-phrase.webp";
import recoveryKeyImage from "../assets/recovery-key-card.webp";

const sourceByKind = {
  recoveryPhrase: secretRecoveryPhraseImage,
  recoveryKey: recoveryKeyImage,
} as const;

const illustrationClassNames = {
  recoveryPhrase: "h-[157px] w-[206px] -rotate-[4.43deg]",
  recoveryKey: "size-[260px]",
} as const;

function Illustration({ kind }: InfoSheetIllustration) {
  return (
    <div className="flex h-[200px] items-center justify-center overflow-hidden">
      <img
        src={sourceByKind[kind]}
        alt=""
        className={`object-contain ${illustrationClassNames[kind]}`}
      />
    </div>
  );
}

export function InfoSheet({
  isOpen,
  ariaLabel,
  title,
  illustration,
  rows,
  paragraphs,
  linkLabel,
  onOpenLink,
  onClose,
  onCloseAutoFocus,
}: InfoSheetProps & { onCloseAutoFocus: () => void }) {
  return (
    <FunnelDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={ariaLabel}
      testID={setupInfoTestIds.sheet}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <DialogHeader density="compact" title={title} onClose={onClose} />
      <DialogBody className="flex flex-col gap-16 px-24 pb-24">
        {illustration ? <Illustration {...illustration} /> : null}
        {rows.length > 0 ? (
          <div className="flex flex-col">
            {rows.map(row => (
              <div key={row.title} className="flex flex-col gap-4 p-12">
                <p className="body-1-semi-bold text-base">{row.title}</p>
                <p className="body-2 text-muted">{row.description}</p>
              </div>
            ))}
          </div>
        ) : null}
        {paragraphs.map(paragraph => (
          <p key={paragraph} className="body-2 px-12 text-muted">
            {paragraph}
          </p>
        ))}
        <Button
          appearance="no-background"
          size="md"
          className="w-full"
          data-testid={setupInfoTestIds.sheetLink}
          onClick={onOpenLink}
        >
          {linkLabel}
        </Button>
      </DialogBody>
    </FunnelDialog>
  );
}
