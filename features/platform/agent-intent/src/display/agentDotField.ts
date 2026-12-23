// The dot field of agent-intent-frontend `features/agents/avatar/agentDotField.ts`, as stills to
// cross-fade: a screen without a canvas can't redraw thousands of dots on every frame.
import type { DotFieldTones } from "./agentMarkDesign";

const SPACING = 6;
const MIN_SIZE = 1.1;
const MAX_SIZE = 3.7;
const MIN_OPACITY = 0.15;
const MAX_OPACITY = 0.6;
const FADE_HEIGHT = 260;
const WAVE_STEPS = 10;
const MASK_STEPS = 8;
const TYPICAL_DOT_OPACITY = 0.4;
const UPDATES_PER_STILL = 30;
const BAND_HEIGHT = 120;
const FOLD_DISTANCE = 260;
const FOLD_DIM = 0.3;

export const DOT_FIELD_HEIGHT = 400;
export const DOT_FIELD_STILLS = 8;
export const DOT_FIELD_LOOP_MS = 10_000;

export type DotGroup = Readonly<{ size: number; opacity: number; wave: number; path: string }>;

function dotMask(x: number, y: number, width: number): number {
  const corner = 1 - 1.05 * Math.hypot((width - x) / (1.3 * width), y / (0.95 * DOT_FIELD_HEIGHT));
  const bottomFade = Math.min(1, (DOT_FIELD_HEIGHT - y) / FADE_HEIGHT);
  return Math.min(1, 1.6 * Math.max(0, corner)) * bottomFade;
}

/** The web's second wave runs 1.4 times faster than the first; here both close the loop together. */
function dotWave(x: number, y: number, width: number, turn: number): number {
  const k = (2 * Math.PI) / (width * 0.9);
  return (
    0.5 +
    0.32 * Math.sin(k * (0.8 * x + 0.6 * y) - turn) +
    0.18 * Math.sin(1.9 * k * (0.3 * x - 0.95 * y) - turn + 1.3)
  );
}

export function dotFieldStill(width: number, still: number): DotGroup[] {
  const turn = (2 * Math.PI * still) / DOT_FIELD_STILLS;
  const paths = new Map<number, string>();
  for (let y = SPACING / 2; y < DOT_FIELD_HEIGHT; y += SPACING) {
    for (let x = SPACING / 2; x < width; x += SPACING) {
      const maskStep = Math.round(dotMask(x, y, width) * MASK_STEPS);
      if (maskStep === 0) continue;
      const waveStep = Math.round(dotWave(x, y, width, turn) * WAVE_STEPS);
      const key = waveStep * (MASK_STEPS + 1) + maskStep;
      paths.set(key, `${paths.get(key) ?? ""}M${x} ${y}h0`);
    }
  }
  return [...paths].map(([key, path]) => {
    const wave = Math.floor(key / (MASK_STEPS + 1)) / WAVE_STEPS;
    const mask = (key % (MASK_STEPS + 1)) / MASK_STEPS;
    return {
      size: MIN_SIZE + (MAX_SIZE - MIN_SIZE) * wave * mask,
      opacity: (MIN_OPACITY + (MAX_OPACITY - MIN_OPACITY) * wave) * mask,
      wave,
      path,
    };
  });
}

/**
 * How visible a still is at `phase`, counted in stills. The two stills on show overlap, so their
 * weights keep the brightness of a dot steady instead of adding up to 1.
 */
export function dotFieldStillOpacity(still: number, phase: number): number {
  "worklet";
  const steppedPhase = Math.round(phase * UPDATES_PER_STILL) / UPDATES_PER_STILL;
  const apart = Math.abs(steppedPhase - still) % DOT_FIELD_STILLS;
  const share = Math.max(0, 1 - Math.min(apart, DOT_FIELD_STILLS - apart));
  return (1 - Math.pow(1 - TYPICAL_DOT_OPACITY, share)) / TYPICAL_DOT_OPACITY;
}

function dotFieldFold(scrollY: number): number {
  "worklet";
  const progress = Math.min(1, Math.max(0, scrollY / FOLD_DISTANCE));
  return progress * progress * (3 - 2 * progress);
}

/**
 * Where the page colour starts covering the dots and over how many px it hides them. The web
 * squeezes the dots' mask into the band instead: this curve leaves about as much of them.
 */
export function dotFieldCurtain(scrollY: number): Readonly<{ top: number; fade: number }> {
  "worklet";
  const fold = dotFieldFold(scrollY);
  return {
    top: (DOT_FIELD_HEIGHT + 15) * Math.pow(1 - fold, 8) - 15,
    fade: 0.8 * (DOT_FIELD_HEIGHT - (DOT_FIELD_HEIGHT - BAND_HEIGHT) * fold),
  };
}

export function dotFieldDim(scrollY: number): number {
  "worklet";
  return 1 - FOLD_DIM * dotFieldFold(scrollY);
}

function hexChannels(hex: string): number[] {
  return [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16));
}

export function mixTones([trough, crest]: DotFieldTones, wave: number): string {
  const top = hexChannels(crest);
  const mixed = hexChannels(trough).map((value, i) => Math.round(value + (top[i] - value) * wave));
  return `rgb(${mixed.join(", ")})`;
}
