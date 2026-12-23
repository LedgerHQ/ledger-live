import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { ArrowLeft, Close } from "@ledgerhq/lumen-ui-react/symbols";

type BackCloseBarProps = Readonly<{
  backLabel: string;
  closeLabel: string;
  onBack: () => void;
  onClose: () => void;
}>;

export function BackCloseBar({ backLabel, closeLabel, onBack, onClose }: BackCloseBarProps) {
  return (
    <div className="relative flex items-center justify-between px-24 pt-40">
      <IconButton
        appearance="no-background"
        size="md"
        icon={ArrowLeft}
        aria-label={backLabel}
        onClick={onBack}
      />
      <IconButton
        appearance="no-background"
        size="md"
        icon={Close}
        aria-label={closeLabel}
        onClick={onClose}
      />
    </div>
  );
}
