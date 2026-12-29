import type { AgentProfileRecord } from "@domain/entity-agent-intent";
import { agentPublicKeyFingerprint } from "./agentFingerprint";

const SOURCE_LABELS: ReadonlyMap<string, string> = new Map([
  ["openclaw", "OpenClaw"],
  ["hermes", "Hermes"],
  ["claude-code", "Claude Code"],
  ["codex", "Codex"],
  ["cursor", "Cursor"],
  ["muse", "Muse"],
  ["grok-bot", "Grok Bot"],
  ["claude-duet", "Claude Duet"],
  ["openai-dots", "OpenAI Dots"],
  ["other", "Other"],
]);

export function shortenKey(agentPubkey: string): string {
  return `${agentPubkey.slice(0, 6)}…${agentPubkey.slice(-4)}`;
}

export function agentName(agentPubkey: string, profile?: AgentProfileRecord): string {
  return profile?.profile.name.trim() || shortenKey(agentPubkey);
}

export function agentSourceLabel(source: string): string {
  return SOURCE_LABELS.get(source) ?? source;
}

export function formatAgentId(agentPubkey: string): string {
  return agentPublicKeyFingerprint(agentPubkey) ?? shortenKey(agentPubkey);
}
