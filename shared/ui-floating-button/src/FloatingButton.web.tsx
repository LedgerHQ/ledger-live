import React, { useCallback, useEffect, useRef, useState } from "react";
import { FLOATING_BUTTON_Z_INDEX } from "./constants";
import type { FloatingButtonProps } from "./FloatingButton.types";
import { clamp } from "./internals";

const BOUNDS_PADDING = {
  top: 60,
  right: 10,
  bottom: 10,
  left: 10,
} as const;

const DEFAULT_WIDTH = 120;
const DEFAULT_HEIGHT = 50;
const DEFAULT_BOTTOM_OFFSET = 60;

type Position = { x: number; y: number };

function clampToViewport(pos: Position, width: number, height: number): Position {
  const maxX = Math.max(BOUNDS_PADDING.left, window.innerWidth - width - BOUNDS_PADDING.right);
  const maxY = Math.max(BOUNDS_PADDING.top, window.innerHeight - height - BOUNDS_PADDING.bottom);

  return {
    x: clamp(pos.x, BOUNDS_PADDING.left, maxX),
    y: clamp(pos.y, BOUNDS_PADDING.top, maxY),
  };
}

function getInitialPosition(
  width: number,
  height: number,
  initialTopOffset?: number,
  storageKey?: string,
): Position {
  if (storageKey) {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Position>;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          return clampToViewport({ x: parsed.x, y: parsed.y }, width, height);
        }
      }
    } catch {
      // Fall back to default position when storage is unavailable or corrupted.
    }
  }

  const defaultY =
    initialTopOffset !== undefined
      ? BOUNDS_PADDING.top + initialTopOffset
      : window.innerHeight - height - BOUNDS_PADDING.bottom - DEFAULT_BOTTOM_OFFSET;

  return clampToViewport(
    {
      x: window.innerWidth - width - BOUNDS_PADDING.right,
      y: defaultY,
    },
    width,
    height,
  );
}

export function FloatingButton({
  children,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  initialTopOffset,
  zIndex = FLOATING_BUTTON_Z_INDEX,
  testID,
  storageKey,
  dragHandleLabel = "Drag to move",
}: FloatingButtonProps) {
  const [position, setPosition] = useState<Position>(() =>
    getInitialPosition(width, height, initialTopOffset, storageKey),
  );
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef<Position>({ x: 0, y: 0 });

  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      setIsDragging(true);
      dragOffset.current = {
        x: event.clientX - position.x,
        y: event.clientY - position.y,
      };
    },
    [position],
  );

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (event: MouseEvent) => {
      setPosition(
        clampToViewport(
          {
            x: event.clientX - dragOffset.current.x,
            y: event.clientY - dragOffset.current.y,
          },
          width,
          height,
        ),
      );
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      if (!storageKey) return;
      setPosition(currentPosition => {
        try {
          localStorage.setItem(storageKey, JSON.stringify(currentPosition));
        } catch {
          // Ignore storage write errors in restricted environments.
        }
        return currentPosition;
      });
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, width, height, storageKey]);

  return (
    <div
      data-testid={testID}
      className="pointer-events-auto fixed"
      style={{
        left: position.x,
        top: position.y,
        zIndex,
        opacity: isDragging ? 0.8 : 1,
      }}
    >
      <div className="flex flex-row gap-8 rounded-sm bg-muted-transparent p-8 shadow-xl select-none">
        <button
          type="button"
          aria-label={dragHandleLabel}
          className="flex cursor-grab items-center justify-center border-0 bg-transparent px-2 text-muted active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          title={dragHandleLabel}
        >
          ⋮⋮
        </button>
        {children}
      </div>
    </div>
  );
}
