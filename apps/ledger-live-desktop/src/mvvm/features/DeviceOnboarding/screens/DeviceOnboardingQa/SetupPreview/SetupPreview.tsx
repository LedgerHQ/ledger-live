import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SetupPreviewView } from "./SetupPreviewView";
import type { SetupPreviewProps } from "./types";
import { useSetupPreviewViewModel } from "./useSetupPreviewViewModel";
import { PREVIEW_COPY } from "./copy";

// Not a Lumen dialog: its centering transform would trap the screen's own dialogs inside it.
export function SetupPreview({ onClose, onCloseAutoFocus }: SetupPreviewProps) {
  const viewModel = useSetupPreviewViewModel({ onClose });
  const layer = useRef<HTMLDialogElement>(null);
  const callbacks = useRef({ onClose, onCloseAutoFocus });

  useEffect(() => {
    callbacks.current = { onClose, onCloseAutoFocus };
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
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) callbacks.current.onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      covered.forEach(element => {
        element.inert = false;
        element.removeAttribute("aria-hidden");
      });
      callbacks.current.onCloseAutoFocus?.();
    };
  }, []);

  return createPortal(
    <dialog
      ref={layer}
      open
      aria-modal="true"
      aria-label={PREVIEW_COPY.title}
      tabIndex={-1}
      className="fixed inset-0 z-dialog-overlay m-0 size-full max-h-none max-w-none border-0 bg-base p-0 outline-none"
    >
      <SetupPreviewView {...viewModel} />
    </dialog>,
    document.body,
  );
}
