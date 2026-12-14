import React, { useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader } from "@ledgerhq/lumen-ui-react";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import type { StakePositionSurfaceViewProps } from "./StakePositionSurfaceView.types";

function SurfaceHeader({
  title,
  isTitleInHeader,
  isDismissible,
}: Pick<StakePositionSurfaceViewProps, "title" | "isTitleInHeader" | "isDismissible">) {
  if (!isDismissible) return <DialogHeader hidden title={title} />;
  if (!isTitleInHeader) return <DialogHeader density="compact" className="!mb-0" />;
  return (
    <>
      <DialogHeader density="compact" className="!mb-0" />
      <h2 className="px-24 pb-12 heading-3-semi-bold text-base">{title}</h2>
    </>
  );
}

function SignalHiddenOnUnmount({ onHidden }: Readonly<{ onHidden?: () => void }>) {
  const onHiddenRef = useRef(onHidden);
  useEffect(() => {
    onHiddenRef.current = onHidden;
  }, [onHidden]);
  useEffect(() => () => onHiddenRef.current?.(), []);
  return null;
}

export function StakePositionSurfaceView({
  isOpen,
  title,
  isTitleInHeader,
  onDismiss,
  onHidden,
  isDismissible,
  children,
  testID,
}: StakePositionSurfaceViewProps) {
  const handleOpenChange = (nextIsOpen: boolean) => {
    if (!nextIsOpen && isDismissible) onDismiss();
  };
  const preventWhileLocked = (event: Event) => {
    if (!isDismissible) event.preventDefault();
  };
  const nameProps = { "aria-label": title, "aria-labelledby": undefined };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        {...nameProps}
        onEscapeKeyDown={preventWhileLocked}
        onInteractOutside={preventWhileLocked}
        data-testid={testID}
      >
        <SignalHiddenOnUnmount onHidden={onHidden} />
        <DialogBackgroundToneProvider>
          <SurfaceHeader
            title={title}
            isTitleInHeader={isTitleInHeader}
            isDismissible={isDismissible}
          />
          {children}
        </DialogBackgroundToneProvider>
      </DialogContent>
    </Dialog>
  );
}
