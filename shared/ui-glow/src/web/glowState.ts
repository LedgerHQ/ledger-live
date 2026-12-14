import { GLOW_DEFAULTS, GLOW_FADE_MS, type GlowParams } from "../glowParams";
import type { Rgb } from "./canvasColor";

export type GlowLook = Readonly<{ params: GlowParams; canvasColor: Rgb }>;

type GlowVisibility = Readonly<{ showTop: boolean; showBottom: boolean; delayMs: number }>;

const MAX_CLOCK_STEP_SECONDS = 0.1;

export class GlowFade {
  value = 0;
  private startValue = 0;
  private targetValue = 0;
  private fadeStartMs: number | null = null;
  private hasTarget = false;

  setTarget(newTargetValue: number, fadeStartMs: number, isInstant: boolean): void {
    if (isInstant || !this.hasTarget) {
      this.value = this.startValue = this.targetValue = newTargetValue;
      this.fadeStartMs = null;
    } else if (newTargetValue !== this.targetValue) {
      this.startValue = this.value;
      this.targetValue = newTargetValue;
      this.fadeStartMs = fadeStartMs;
    }
    this.hasTarget = true;
  }

  jumpToTarget(): void {
    this.value = this.startValue = this.targetValue;
    this.fadeStartMs = null;
  }

  isMovingAt(nowMs: number): boolean {
    return this.fadeStartMs !== null && nowMs >= this.fadeStartMs;
  }

  stepAndTellIfStillFading(nowMs: number): boolean {
    if (this.fadeStartMs === null) return false;
    const progress = Math.min(Math.max((nowMs - this.fadeStartMs) / GLOW_FADE_MS, 0), 1);
    this.value = this.startValue + (this.targetValue - this.startValue) * progress;
    const isFinished = progress >= 1;
    if (isFinished) this.fadeStartMs = null;
    return !isFinished;
  }
}

export class GlowState {
  look: GlowLook = { params: GLOW_DEFAULTS, canvasColor: [0, 0, 0] };
  wakeRenderLoop: (() => void) | null = null;
  readonly topFade = new GlowFade();
  readonly bottomFade = new GlowFade();
  elapsedSeconds = 0;
  private lastFrameMs: number | null = null;

  syncWithProps(
    { showTop, showBottom, delayMs }: GlowVisibility,
    look: GlowLook,
    isReduceMotion: boolean,
  ): void {
    const fadeStartMs = performance.now() + delayMs;
    this.look = look;
    this.topFade.setTarget(showTop ? 1 : 0, fadeStartMs, isReduceMotion);
    this.bottomFade.setTarget(showBottom ? 1 : 0, fadeStartMs, isReduceMotion);
    this.wakeRenderLoop?.();
  }

  updateCanvasColor(canvasColor: Rgb): void {
    this.look = { ...this.look, canvasColor };
    this.wakeRenderLoop?.();
  }

  jumpFadesToTargets(): void {
    this.topFade.jumpToTarget();
    this.bottomFade.jumpToTarget();
  }

  advanceClock(nowMs: number, isReduceMotion: boolean): void {
    if (this.lastFrameMs !== null && !isReduceMotion) {
      const secondsSinceLastFrame = (nowMs - this.lastFrameMs) / 1000;
      this.elapsedSeconds += Math.min(secondsSinceLastFrame, MAX_CLOCK_STEP_SECONDS);
    }
    this.lastFrameMs = nowMs;
  }

  stepFadesAndTellIfStillFading(nowMs: number): boolean {
    const isTopFading = this.topFade.stepAndTellIfStillFading(nowMs);
    const isBottomFading = this.bottomFade.stepAndTellIfStillFading(nowMs);
    return isTopFading || isBottomFading;
  }

  isFadingAt(nowMs: number): boolean {
    return this.topFade.isMovingAt(nowMs) || this.bottomFade.isMovingAt(nowMs);
  }

  isInvisible(): boolean {
    return this.topFade.value === 0 && this.bottomFade.value === 0;
  }

  forgetLastFrame(): void {
    this.lastFrameMs = null;
  }
}
