const SOURCE_LABELS: Readonly<Record<string, string>> = {
  openclaw: "OpenClaw",
  hermes: "Hermes",
  "claude-code": "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  muse: "Muse",
  "grok-bot": "Grok Bot",
  other: "Other",
};

export function agentSourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}
