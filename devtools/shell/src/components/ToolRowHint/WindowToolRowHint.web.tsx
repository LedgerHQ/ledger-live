import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const HINT_DELAY_MS = 200;
const HINT_GAP_PX = 4;

type HintPosition = Readonly<{ top: number; right: number; container: HTMLElement }>;

type WindowToolRowHintProps = Readonly<{
  hint: string;
  children: ReactNode;
}>;

/**
 * The Lumen tooltip portals into the main window's document, so DevTools' own window portals
 * its hint into its own document body instead, out of the row and its clipping ancestors.
 */
export function WindowToolRowHint({ hint, children }: WindowToolRowHintProps) {
  const [position, setPosition] = useState<HintPosition | null>(null);
  const trigger = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const open = () => {
    timer.current = setTimeout(() => {
      const node = trigger.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      setPosition({
        top: rect.top + rect.height / 2,
        right: node.ownerDocument.documentElement.clientWidth - rect.left + HINT_GAP_PX,
        container: node.ownerDocument.body,
      });
    }, HINT_DELAY_MS);
  };
  const close = () => {
    clearTimeout(timer.current);
    setPosition(null);
  };

  return (
    <span ref={trigger} className="inline-flex" onMouseEnter={open} onMouseLeave={close}>
      {children}
      {position &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: position.top, right: position.right }}
            className="pointer-events-none fixed z-tooltip -translate-y-1/2 w-max max-w-224 rounded-xs bg-interactive px-8 py-4 body-3 text-on-interactive"
          >
            {hint}
          </div>,
          position.container,
        )}
    </span>
  );
}
