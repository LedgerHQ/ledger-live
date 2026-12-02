import { ANTHROPIC_API_URL } from "./internals/clientOptions";
import { requestParams } from "./internals/requestParams";
import type { ClaudeRequestFacts } from "./types";

export function describeClaudeRequest(): ClaudeRequestFacts {
  const params = requestParams({ system: [""], prompt: "", effort: "high" });
  return {
    model: params.model,
    maxOutputTokens: params.max_tokens,
    host: new URL(ANTHROPIC_API_URL).host,
    serverSideFallbacks: params.fallbacks === "default",
  };
}
