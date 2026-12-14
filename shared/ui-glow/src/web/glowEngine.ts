import { createGlowRenderer, type GlowRenderer } from "./glowRenderer";
import type { GlowState } from "./glowState";

export const CONTEXT_RESTORE_TIMEOUT_MS = 2000;
const MAX_PIXEL_RATIO = 1;
const STEADY_FRAME_MS = 1000 / 30 - 4;

type Phase =
  | { name: "starting" }
  | { name: "idle"; renderer: GlowRenderer }
  | { name: "frameRequested"; renderer: GlowRenderer; animationFrameId: number }
  | { name: "waitingForContextRestore"; timeoutId: ReturnType<typeof setTimeout> }
  | { name: "showingFallbackUntilRestore" }
  | { name: "restoredWhileHiddenBehindFallback" }
  | { name: "releasedWhileHidden" }
  | { name: "stopped" };

const getReduceMotionQuery = () =>
  typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : undefined;

export const prefersReducedMotion = (): boolean => getReduceMotionQuery()?.matches ?? false;

const getCurrentPixelRatioQuery = () =>
  typeof window.matchMedia === "function"
    ? window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
    : undefined;

export function startGlowEngine({
  canvas,
  state,
  onFail,
  onRecover,
}: {
  canvas: HTMLCanvasElement;
  state: GlowState;
  onFail: (message: string) => void;
  onRecover: () => void;
}): () => void {
  const reduceMotionQuery = getReduceMotionQuery();
  let phase: Phase = { name: "starting" };
  let webGlContext: WebGLRenderingContext | null = null;
  let loseContextExtension: WEBGL_lose_context | null = null;
  let pixelRatioQuery: MediaQueryList | undefined;
  let lastDrawMs: number | null = null;

  function createRendererOnCanvas(): GlowRenderer {
    webGlContext = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!webGlContext) throw new Error("WebGL is not available");
    loseContextExtension = webGlContext.getExtension("WEBGL_lose_context");
    return createGlowRenderer(webGlContext);
  }

  function enterPhase(nextPhase: Phase) {
    const previousPhase = phase;
    if (previousPhase.name === "frameRequested") {
      cancelAnimationFrame(previousPhase.animationFrameId);
    }
    if (previousPhase.name === "waitingForContextRestore") {
      clearTimeout(previousPhase.timeoutId);
    }
    const isKeepingRenderer =
      "renderer" in previousPhase &&
      "renderer" in nextPhase &&
      previousPhase.renderer === nextPhase.renderer;
    if ("renderer" in previousPhase && !isKeepingRenderer) {
      previousPhase.renderer.release();
    }
    phase = nextPhase;
  }

  function stop() {
    if (phase.name === "stopped") return;
    enterPhase({ name: "stopped" });
    resizeObserver?.disconnect();
    reduceMotionQuery?.removeEventListener("change", handleReduceMotionChange);
    pixelRatioQuery?.removeEventListener("change", handlePixelRatioChange);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    canvas.removeEventListener("webglcontextrestored", handleContextRestored);
    state.forgetLastFrame();
    state.wakeRenderLoop = null;
  }

  function stopAndReportFailure(error: unknown) {
    stop();
    onFail(error instanceof Error ? error.message : String(error));
  }

  function requestFrameIfIdle() {
    if (phase.name !== "idle") return;
    enterPhase({
      name: "frameRequested",
      renderer: phase.renderer,
      animationFrameId: requestAnimationFrame(drawFrame),
    });
  }

  function drawNextFrameAtOnce() {
    lastDrawMs = null;
    requestFrameIfIdle();
  }

  function resizeCanvasToItsParent(): { width: number; height: number; pixelRatio: number } {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
    const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    return { width, height, pixelRatio };
  }

  function drawFrame(nowMs: number) {
    if (phase.name !== "frameRequested") return;
    const { renderer } = phase;
    enterPhase({ name: "idle", renderer });

    const isTooSoonForASteadyFrame =
      lastDrawMs !== null && !state.isFadingAt(nowMs) && nowMs - lastDrawMs < STEADY_FRAME_MS;
    if (isTooSoonForASteadyFrame) {
      requestFrameIfIdle();
      return;
    }
    lastDrawMs = nowMs;

    const isReduceMotion = reduceMotionQuery?.matches ?? false;
    state.advanceClock(nowMs, isReduceMotion);
    const isStillFading = state.stepFadesAndTellIfStillFading(nowMs);

    try {
      renderer.draw({
        ...resizeCanvasToItsParent(),
        seconds: state.elapsedSeconds,
        fadeTop: state.topFade.value,
        fadeBottom: state.bottomFade.value,
        canvasColor: state.look.canvasColor,
        params: state.look.params,
      });
    } catch (error) {
      stopAndReportFailure(error);
      return;
    }

    const canSleep = !isStillFading && (isReduceMotion || state.isInvisible());
    if (!canSleep) requestFrameIfIdle();
  }

  function handleReduceMotionChange() {
    if (reduceMotionQuery?.matches) state.jumpFadesToTargets();
    drawNextFrameAtOnce();
  }

  function watchPixelRatio() {
    pixelRatioQuery?.removeEventListener("change", handlePixelRatioChange);
    pixelRatioQuery = getCurrentPixelRatioQuery();
    pixelRatioQuery?.addEventListener("change", handlePixelRatioChange);
  }

  function handlePixelRatioChange() {
    watchPixelRatio();
    drawNextFrameAtOnce();
  }

  function waitForContextRestore() {
    enterPhase({
      name: "waitingForContextRestore",
      timeoutId: setTimeout(showFallbackUntilRestore, CONTEXT_RESTORE_TIMEOUT_MS),
    });
  }

  function showFallbackUntilRestore() {
    enterPhase({ name: "showingFallbackUntilRestore" });
    state.forgetLastFrame();
    onFail("WebGL context lost");
  }

  function handleContextLost(event: Event) {
    event.preventDefault();
    if (phase.name === "waitingForContextRestore") {
      setTimeout(restoreContextIfStillWaiting, 0);
      return;
    }
    if (phase.name !== "idle" && phase.name !== "frameRequested") return;
    waitForContextRestore();
  }

  function restoreContextIfStillWaiting() {
    if (phase.name === "waitingForContextRestore") loseContextExtension?.restoreContext();
  }

  function handleContextRestored() {
    if (phase.name === "waitingForContextRestore") {
      startDrawingWithNewRenderer();
    } else if (phase.name === "showingFallbackUntilRestore") {
      if (document.hidden) enterPhase({ name: "restoredWhileHiddenBehindFallback" });
      else recoverFromFallback();
    }
  }

  function recoverFromFallback() {
    if (startDrawingWithNewRenderer()) onRecover();
  }

  function startDrawingWithNewRenderer(): boolean {
    try {
      enterPhase({ name: "idle", renderer: createRendererOnCanvas() });
    } catch (error) {
      stopAndReportFailure(error);
      return false;
    }
    drawNextFrameAtOnce();
    return true;
  }

  function handleVisibilityChange() {
    if (document.hidden) releaseGpuWhileHidden();
    else takeGpuBackAfterHidden();
  }

  function releaseGpuWhileHidden() {
    if (
      phase.name === "stopped" ||
      phase.name === "releasedWhileHidden" ||
      phase.name === "showingFallbackUntilRestore" ||
      phase.name === "restoredWhileHiddenBehindFallback"
    ) {
      return;
    }
    enterPhase({ name: "releasedWhileHidden" });
    state.forgetLastFrame();
    if (webGlContext && !webGlContext.isContextLost()) loseContextExtension?.loseContext();
  }

  function takeGpuBackAfterHidden() {
    if (phase.name === "restoredWhileHiddenBehindFallback") {
      if (webGlContext?.isContextLost()) enterPhase({ name: "showingFallbackUntilRestore" });
      else recoverFromFallback();
      return;
    }
    if (phase.name !== "releasedWhileHidden") return;
    if (!webGlContext?.isContextLost()) {
      startDrawingWithNewRenderer();
      return;
    }
    waitForContextRestore();
    loseContextExtension?.restoreContext();
  }

  const resizeObserver =
    typeof ResizeObserver === "function" ? new ResizeObserver(drawNextFrameAtOnce) : undefined;
  resizeObserver?.observe(canvas);
  reduceMotionQuery?.addEventListener("change", handleReduceMotionChange);
  watchPixelRatio();
  document.addEventListener("visibilitychange", handleVisibilityChange);
  canvas.addEventListener("webglcontextlost", handleContextLost);
  canvas.addEventListener("webglcontextrestored", handleContextRestored);
  state.wakeRenderLoop = drawNextFrameAtOnce;

  if (document.hidden) enterPhase({ name: "releasedWhileHidden" });
  else startDrawingWithNewRenderer();

  return stop;
}
