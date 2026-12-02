export type ClaudeEffort = "low" | "medium" | "high" | "xhigh" | "max";

export type ClaudeFallbackChange = Readonly<{ fromModel: string; toModel: string }>;

export type ClaudeTextRequest = Readonly<{
  apiKey: string;
  system: readonly [string] | readonly [string, string];
  prompt: string;
  effort: ClaudeEffort;
  signal?: AbortSignal;
  onText: (delta: string) => void;
  onFallback?: (change: ClaudeFallbackChange) => void;
}>;

export type ClaudeRequestFacts = Readonly<{
  model: string;
  maxOutputTokens: number;
  host: string;
  serverSideFallbacks: boolean;
}>;

export type ClaudeTextStatus =
  | "complete"
  | "truncated"
  | "refused"
  | "context-exceeded"
  | "incomplete";

export type ClaudeTextUsage = Readonly<{
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}>;

export type ClaudeTextResult = Readonly<{
  status: ClaudeTextStatus;
  text: string;
  model: string;
  refusalCategory: string | null;
  requestId: string | null;
  usage: ClaudeTextUsage;
}>;
