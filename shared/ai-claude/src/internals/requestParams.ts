import type {
  BetaMessageStreamParams,
  BetaTextBlockParam,
} from "@anthropic-ai/sdk/resources/beta/messages";
import type { ClaudeTextRequest } from "../types";

const CLAUDE_MODEL = "claude-opus-5-5";
const MAX_OUTPUT_TOKENS = 64_000;
const SERVER_SIDE_FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function requestParams({
  system,
  prompt,
  effort,
}: Pick<ClaudeTextRequest, "system" | "prompt" | "effort">): BetaMessageStreamParams {
  const [cachedPart, requestPart] = system;
  const cachedBlock: BetaTextBlockParam = {
    type: "text",
    text: cachedPart,
    cache_control: { type: "ephemeral" },
  };
  const requestBlocks: BetaTextBlockParam[] =
    requestPart === undefined ? [] : [{ type: "text", text: requestPart }];
  return {
    model: CLAUDE_MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    betas: [SERVER_SIDE_FALLBACK_BETA],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort },
    system: [cachedBlock, ...requestBlocks],
    messages: [{ role: "user", content: prompt }],
  };
}
