import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SetupPreviewView } from "./SetupPreviewView";
import type { SetupPreviewProps } from "./types";
import { useSetupPreviewViewModel } from "./useSetupPreviewViewModel";
import { PREVIEW_COPY } from "./copy";

// Not a Lumen dialog: its centering transform would trap the screen's own dialogs inside it.
export function SetupPreview({ onClose, onCloseAutoFocus }: SetupPreviewProps) {
  const viewModel = useSetupPreviewViewModel({ onClose });
  const layer = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(onCloseAutoFocus);

  useEffect(() => {
    restoreFocus.current = onCloseAutoFocus;
  });

  useEffect(() => {
    layer.current?.focus();
    const covered = [...document.body.children].filter(
      (element): element is HTMLElement =>
        element instanceof HTMLElement && element !== layer.current,
    );
    covered.forEach(element => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });
    return () => {
      covered.forEach(element => {
        element.inert = false;
        element.removeAttribute("aria-hidden");
      });
      restoreFocus.current?.();
    };
  }, []);

  return createPortal(
    <div
      ref={layer}
      role="dialog"
      aria-modal="true"
      aria-label={PREVIEW_COPY.title}
      tabIndex={-1}
      className="fixed inset-0 z-dialog-overlay bg-base outline-none"
      onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented) onClose();
      }}
    >
      <SetupPreviewView {...viewModel} />
    </div>,
    document.body,
  );
}
