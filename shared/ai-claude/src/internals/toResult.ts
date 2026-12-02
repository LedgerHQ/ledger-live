import type {
  BetaContentBlock,
  BetaMessage,
  BetaStopReason,
} from "@anthropic-ai/sdk/resources/beta/messages";
import type { ClaudeTextResult, ClaudeTextStatus } from "../types";

const STATUS_BY_STOP_REASON: ReadonlyMap<BetaStopReason | null, ClaudeTextStatus> = new Map<
  BetaStopReason | null,
  ClaudeTextStatus
>([
  ["end_turn", "complete"],
  ["stop_sequence", "complete"],
  ["max_tokens", "truncated"],
  ["refusal", "refused"],
  ["model_context_window_exceeded", "context-exceeded"],
]);

const joinText = (content: readonly BetaContentBlock[]) =>
  content.flatMap(block => (block.type === "text" ? [block.text] : [])).join("");

export function toResult(message: BetaMessage, requestId: string | null): ClaudeTextResult {
  const status = STATUS_BY_STOP_REASON.get(message.stop_reason) ?? "incomplete";
  const refused = status === "refused";
  return {
    status,
    text: refused ? "" : joinText(message.content),
    model: message.model,
    refusalCategory: refused ? (message.stop_details?.category ?? null) : null,
    requestId,
    usage: {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
      cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
      cacheWriteTokens: message.usage.cache_creation_input_tokens ?? 0,
    },
  };
}
