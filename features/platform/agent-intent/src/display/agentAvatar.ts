import { AGENT_MARK_PALETTES, AGENT_MARK_SHAPES } from "./agentMarkDesign";

export type AgentAvatar = Readonly<{ shape: number; palette: number }>;

const ICON_REF_PATTERN = /^agent-mark:v1:(\d{1,2}):(\d{1,2})$/;

function oneTo(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

const ALL_AGENT_AVATARS: readonly AgentAvatar[] = oneTo(AGENT_MARK_PALETTES.length).flatMap(
  palette => oneTo(AGENT_MARK_SHAPES.length).map(shape => ({ shape, palette })),
);

function isInRange(value: number, count: number): boolean {
  return value >= 1 && value <= count;
}

export function formatAgentIconRef({ shape, palette }: AgentAvatar): string {
  return `agent-mark:v1:${shape}:${palette}`;
}

export function parseAgentIconRef(iconRef: string | undefined): AgentAvatar | undefined {
  const match = iconRef === undefined ? null : ICON_REF_PATTERN.exec(iconRef);
  if (!match) return undefined;
  const shape = Number(match[1]);
  const palette = Number(match[2]);
  if (
    !isInRange(shape, AGENT_MARK_SHAPES.length) ||
    !isInRange(palette, AGENT_MARK_PALETTES.length)
  ) {
    return undefined;
  }
  return { shape, palette };
}

function compareScores(a: readonly number[], b: readonly number[]): number {
  const firstDifference = a.findIndex((value, index) => value !== b[index]);
  return firstDifference === -1 ? 0 : a[firstDifference] - b[firstDifference];
}

export function pickAgentAvatar(
  taken: readonly AgentAvatar[],
  random: () => number = Math.random,
): AgentAvatar {
  return pickFrom(ALL_AGENT_AVATARS, taken, random);
}

/**
 * Like `pickAgentAvatar`, but never `current`, and among equally free images one not `shown` yet:
 * an image no other agent uses always comes before a taken one.
 */
export function pickAnotherAgentAvatar(
  taken: readonly AgentAvatar[],
  shown: readonly AgentAvatar[],
  current: AgentAvatar,
  random: () => number = Math.random,
): AgentAvatar {
  const others = ALL_AGENT_AVATARS.filter(candidate => !isSameAvatar(candidate, current));
  return pickFrom(others, taken, random, candidate =>
    shown.some(avatar => isSameAvatar(avatar, candidate)) ? 1 : 0,
  );
}

function isSameAvatar(a: AgentAvatar, b: AgentAvatar): boolean {
  return a.shape === b.shape && a.palette === b.palette;
}

function pickFrom(
  candidates: readonly AgentAvatar[],
  taken: readonly AgentAvatar[],
  random: () => number,
  seen: (candidate: AgentAvatar) => number = () => 0,
): AgentAvatar {
  const count = (matches: (avatar: AgentAvatar) => boolean) => taken.filter(matches).length;
  const scored = candidates.map(candidate => ({
    avatar: candidate,
    score: [
      count(avatar => isSameAvatar(avatar, candidate)),
      seen(candidate),
      count(avatar => avatar.palette === candidate.palette),
      count(avatar => avatar.shape === candidate.shape),
    ],
  }));
  const lowest = scored.reduce(
    (min, entry) => (compareScores(entry.score, min.score) < 0 ? entry : min),
    scored[0],
  ).score;
  const leastUsed = scored.filter(entry => compareScores(entry.score, lowest) === 0);
  return leastUsed[Math.min(Math.floor(random() * leastUsed.length), leastUsed.length - 1)].avatar;
}
