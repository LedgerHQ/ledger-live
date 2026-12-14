import React, { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { GlowProps } from "../Glow.types";
import { GLOW_DEFAULTS } from "../glowParams";
import { parseCssColorToRgb } from "./canvasColor";
import { watchColorSchemeChanges } from "./colorSchemeWatcher";
import { prefersReducedMotion, startGlowEngine } from "./glowEngine";
import { GlowState } from "./glowState";

const FILL_PARENT_WITHOUT_BLOCKING_CLICKS: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  display: "block",
  pointerEvents: "none",
};

const HIDDEN_BEHIND_FALLBACK: CSSProperties = {
  ...FILL_PARENT_WITHOUT_BLOCKING_CLICKS,
  visibility: "hidden",
};

const colorScopeOf = (canvas: HTMLCanvasElement | null): Element =>
  canvas?.parentElement ?? document.body;

export function Glow({
  showTop = true,
  showBottom = false,
  delayMs = 0,
  canvasColor = "#000000",
  params,
  fallback,
  testID,
}: GlowProps) {
  const [state] = useState(() => new GlowState());
  const [hasFailed, setHasFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const resolveCanvasColor = useCallback(
    () => parseCssColorToRgb(canvasColor, colorScopeOf(canvasRef.current)),
    [canvasColor],
  );

  useLayoutEffect(() => {
    state.syncWithProps(
      { showTop, showBottom, delayMs },
      { params: { ...GLOW_DEFAULTS, ...params }, canvasColor: resolveCanvasColor() },
      prefersReducedMotion(),
    );
  }, [state, showTop, showBottom, delayMs, params, resolveCanvasColor]);

  useLayoutEffect(() => {
    if (hasFailed) return;
    state.updateCanvasColor(resolveCanvasColor());
    return watchColorSchemeChanges(colorScopeOf(canvasRef.current), () =>
      state.updateCanvasColor(resolveCanvasColor()),
    );
  }, [state, resolveCanvasColor, hasFailed]);

  const startGlowOnCanvas = useCallback(
    (canvas: HTMLCanvasElement) => {
      canvasRef.current = canvas;
      const stopGlowEngine = startGlowEngine({
        canvas,
        state,
        onFail: message => {
          console.warn(`[Glow] ${message}`);
          setHasFailed(true);
        },
        onRecover: () => setHasFailed(false),
      });
      return () => {
        canvasRef.current = null;
        stopGlowEngine();
      };
    },
    [state],
  );

  return (
    <>
      <canvas
        ref={startGlowOnCanvas}
        style={hasFailed ? HIDDEN_BEHIND_FALLBACK : FILL_PARENT_WITHOUT_BLOCKING_CLICKS}
        data-testid={hasFailed ? undefined : testID}
      />
      {hasFailed && (
        <div style={FILL_PARENT_WITHOUT_BLOCKING_CLICKS} data-testid={testID} aria-hidden="true">
          {fallback}
        </div>
      )}
    </>
  );
}
