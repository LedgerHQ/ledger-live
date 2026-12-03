import { AGENT_MARK_PALETTES, AGENT_MARK_SHAPES } from "./agentMarkDesign";

export type AgentAvatar = Readonly<{ shape: number; palette: number }>;

const ICON_REF_PATTERN = /^agent-mark:v1:(\d{1,2}):(\d{1,2})$/;

function isInRange(value: number, count: number): boolean {
  return value >= 1 && value <= count;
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
