import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SetupPreviewView } from "./SetupPreviewView";
import type { SetupPreviewProps } from "./types";
import { useSetupPreviewViewModel } from "./useSetupPreviewViewModel";
import { PREVIEW_COPY } from "./copy";

// Not a Lumen dialog: its centering transform would trap the screen's own dialogs inside it.
export function SetupPreview({ onClose, onCloseAutoFocus }: SetupPreviewProps) {
  const viewModel = useSetupPreviewViewModel({ onClose });
  const layerRef = useRef<HTMLDialogElement>(null);
  const callbacks = useRef({ onClose, onCloseAutoFocus });

  useEffect(() => {
    callbacks.current = { onClose, onCloseAutoFocus };
  });

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    layer.focus();
    const covered = [...document.body.children]
      .filter(
        (element): element is HTMLElement => element instanceof HTMLElement && element !== layer,
      )
      .map(element => ({
        element,
        inert: element.inert,
        ariaHidden: element.getAttribute("aria-hidden"),
      }));
    covered.forEach(({ element }) => {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) callbacks.current.onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      covered.forEach(({ element, inert, ariaHidden }) => {
        element.inert = inert;
        if (ariaHidden === null) element.removeAttribute("aria-hidden");
        else element.setAttribute("aria-hidden", ariaHidden);
      });
      if (!layer.isConnected) callbacks.current.onCloseAutoFocus?.();
    };
  }, []);

  return createPortal(
    <dialog
      ref={layerRef}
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
