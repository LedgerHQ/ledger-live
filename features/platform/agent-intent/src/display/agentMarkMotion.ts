// The "Trace" motion of the design's Agent Icon Motion Lab, without its SVG blur filter: on Android
// that filter is rebuilt on every frame and its strength is capped in pixels.
import { AGENT_MARK_SHAPES, type AgentMarkCircle } from "./agentMarkDesign";

const CIRCLE_RADIUS = 8;
const DOT_APPEAR_MS = 620;
const MERGE_BLUR = 2.25;
const MERGE_SPEED = 1.15;
// Fitted by eye to the lab's blur filter.
const SWALLOW_BY_BLUR = 1.29;
const NECK_ARC_BY_BLUR = 1.6;
const NECK_ARC_LOST_BY_GAP = 0.75;
const NEIGHBOUR_DISTANCE = 17;

/** When each circle of `AGENT_MARK_SHAPES` appears, as the lab orders them: base first, then shape. */
const APPEAR_DELAYS_MS: readonly (readonly number[])[] = [
  [140, 210, 0, 140, 400, 470, 0, 540, 610, 680, 140, 0, 70],
  [610, 470, 260, 400, 70, 540, 680, 330, 70, 0, 0],
  [470, 610, 260, 680, 0, 540, 400, 330, 0, 70, 70],
  [70, 540, 610, 400, 680, 0, 470, 210, 140, 140],
  [610, 330, 0, 400, 140, 540, 70, 680, 470, 140],
  [70, 540, 610, 400, 680, 0, 470, 210, 140, 140],
  [610, 330, 0, 470, 140, 680, 70, 540, 400, 140],
  [70, 470, 540, 610, 400, 610, 0, 680, 140, 140, 210],
  [70, 70, 70, 70, 0, 140, 330, 400, 0, 140, 470, 470, 470],
  [330, 330, 260, 400, 190, 400, 0, 330, 400, 470, 0, 0, 0],
  [540, 140, 140, 610, 330, 400, 70, 610, 470, 680, 70, 0, 140],
  [540, 140, 140, 610, 330, 400, 70, 610, 470, 680, 70, 0, 140],
  [330, 400, 330, 400, 0, 70, 260, 0, 0, 70, 400, 400, 470],
  [330, 400, 330, 400, 0, 70, 260, 330, 0, 70, 400, 400, 400],
  [70, 470, 540, 610, 400, 610, 0, 680, 140, 140, 210],
];

export type MarkDot = Readonly<{ x: number; y: number; highlighted: boolean; delayMs: number }>;
export type MarkNeck = readonly [from: MarkDot, to: MarkDot];
export type MarkMotion = Readonly<{
  durationMs: number;
  dots: readonly MarkDot[];
  necks: readonly MarkNeck[];
}>;

function markMotion(circles: readonly AgentMarkCircle[], delaysMs: readonly number[]): MarkMotion {
  const dots = circles.map(([x, y, highlighted], i) => ({
    x,
    y,
    highlighted,
    delayMs: delaysMs[i],
  }));
  return {
    durationMs: Math.max(...delaysMs) + DOT_APPEAR_MS,
    dots,
    necks: dots.flatMap((from, i) =>
      dots
        .slice(i + 1)
        .filter(to => Math.hypot(to.x - from.x, to.y - from.y) <= NEIGHBOUR_DISTANCE)
        .map((to): MarkNeck => [from, to]),
    ),
  };
}

export const AGENT_MARK_MOTIONS: readonly MarkMotion[] = AGENT_MARK_SHAPES.map((circles, i) =>
  markMotion(circles, APPEAR_DELAYS_MS[i]),
);

function settle(progress: number): number {
  "worklet";
  const swing = 5.3666 * progress;
  return 1 - Math.exp(-7.1554 * progress) * (Math.cos(swing) + 1.3333 * Math.sin(swing));
}

/** The lab's spring at bounce 0.25: it peaks 1.5% above the final size. */
function spring(progress: number): number {
  "worklet";
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return settle(progress) / settle(1);
}

/** How strongly the dots merge: the lab's blur radius, which runs out before the last dot settles. */
function mergeBlur(elapsedMs: number, durationMs: number): number {
  "worklet";
  return MERGE_BLUR * Math.max(0, 1 - (MERGE_SPEED * elapsedMs) / durationMs);
}

/** The blur swallows a dot that is still small, so it comes out of nothing without fading in. */
export function markDotScale(elapsedMs: number, delayMs: number, durationMs: number): number {
  "worklet";
  const scale = spring((elapsedMs - delayMs) / DOT_APPEAR_MS);
  if (scale === 0) return 0;
  const swallowed = Math.min(
    1,
    SWALLOW_BY_BLUR * Math.pow(mergeBlur(elapsedMs, durationMs) / (scale * CIRCLE_RADIUS), 2),
  );
  return scale * Math.sqrt(1 - swallowed * swallowed);
}

/** The liquid between two dots: two arcs that touch both, tighter as they part or the blur fades. */
function neckPath([from, to]: MarkNeck, elapsedMs: number, durationMs: number): string {
  "worklet";
  const fromRadius = CIRCLE_RADIUS * markDotScale(elapsedMs, from.delayMs, durationMs);
  const toRadius = CIRCLE_RADIUS * markDotScale(elapsedMs, to.delayMs, durationMs);
  if (fromRadius === 0 || toRadius === 0) return "";
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const gap = Math.max(0, distance - fromRadius - toRadius);
  const arc = NECK_ARC_BY_BLUR * mergeBlur(elapsedMs, durationMs) - NECK_ARC_LOST_BY_GAP * gap;
  if (arc <= 0) return "";

  const fromReach = fromRadius + arc;
  const toReach = toRadius + arc;
  const along = (fromReach * fromReach - toReach * toReach + distance * distance) / (2 * distance);
  const across = Math.sqrt(Math.max(0, fromReach * fromReach - along * along));
  if (across <= arc) return "";

  const ux = (to.x - from.x) / distance;
  const uy = (to.y - from.y) / distance;
  const touch = (dot: MarkDot, radius: number, side: number) => {
    "worklet";
    const arcX = from.x + ux * along - uy * across * side;
    const arcY = from.y + uy * along + ux * across * side;
    const share = radius / (radius + arc);
    return `${(dot.x + (arcX - dot.x) * share).toFixed(2)} ${(dot.y + (arcY - dot.y) * share).toFixed(2)}`;
  };
  const curve = `A${arc.toFixed(2)} ${arc.toFixed(2)} 0 0 1`;
  return `M${touch(from, fromRadius, 1)}${curve} ${touch(to, toRadius, 1)}L${touch(to, toRadius, -1)}${curve} ${touch(from, fromRadius, -1)}Z`;
}

export function markNecksPath(
  necks: readonly MarkNeck[],
  elapsedMs: number,
  durationMs: number,
): string {
  "worklet";
  return necks.map(neck => neckPath(neck, elapsedMs, durationMs)).join("");
}
