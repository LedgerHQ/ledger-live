import React from "react";
import { DialogBody, DialogHeader } from "@ledgerhq/lumen-ui-react";

type Props = Readonly<{
  title?: string;
  onBack?: () => void;
  onClose: () => void;
  children: React.ReactNode;
}>;

export function StepScreen({ title, onBack, onClose, children }: Props) {
  if (!title) {
    return (
      <>
        <DialogHeader density="compact" onClose={onClose} className="!mb-0" />
        <DialogBody className="!mb-0 flex min-h-0 flex-col px-24 pb-24">{children}</DialogBody>
      </>
    );
  }

  return (
    <>
      <DialogHeader density="expanded" title={title} onBack={onBack} onClose={onClose} />
      <DialogBody className="flex flex-col gap-24 pb-24 pt-12">{children}</DialogBody>
    </>
  );
}
