import type { BetaStopReason } from "@anthropic-ai/sdk/resources/beta/messages";

export type SseBlock =
  | Readonly<{ type: "thinking" }>
  | Readonly<{ type: "text"; deltas: readonly string[] }>
  | Readonly<{ type: "fallback"; fromModel: string; toModel: string }>;

export type SseScenario = Readonly<{
  model: string;
  blocks: readonly SseBlock[];
  stopReason: BetaStopReason;
  stopDetails: Readonly<{ category: string | null }> | null;
  usage: Readonly<{
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number | null;
    cacheWriteTokens: number | null;
  }>;
}>;

export type SseEvent = Readonly<{ type: string }> & Readonly<Record<string, unknown>>;

function blockEvents(block: SseBlock, index: number): SseEvent[] {
  switch (block.type) {
    case "thinking":
      return [
        {
          type: "content_block_start",
          index,
          content_block: { type: "thinking", thinking: "", signature: "" },
        },
        {
          type: "content_block_delta",
          index,
          delta: { type: "signature_delta", signature: "thinking-signature" },
        },
        { type: "content_block_stop", index },
      ];
    case "text":
      return [
        {
          type: "content_block_start",
          index,
          content_block: { type: "text", text: "", citations: null },
        },
        ...block.deltas.map(text => ({
          type: "content_block_delta",
          index,
          delta: { type: "text_delta", text },
        })),
        { type: "content_block_stop", index },
      ];
    case "fallback":
      return [
        {
          type: "content_block_start",
          index,
          content_block: {
            type: "fallback",
            from: { model: block.fromModel },
            to: { model: block.toModel },
            trigger: { type: "refusal", category: "cyber" },
          },
        },
        { type: "content_block_stop", index },
      ];
  }
}

export function anthropicSseEvents(scenario: SseScenario): SseEvent[] {
  const stopDetails = scenario.stopDetails && {
    type: "refusal",
    ...scenario.stopDetails,
    explanation: null,
    fallback_credit_token: null,
    fallback_has_prefill_claim: null,
    recommended_model: null,
  };
  return [
    {
      type: "message_start",
      message: {
        id: "msg_test",
        type: "message",
        role: "assistant",
        model: scenario.model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        stop_details: null,
        container: null,
        context_management: null,
        diagnostics: null,
        usage: {
          input_tokens: scenario.usage.inputTokens,
          output_tokens: 1,
          cache_read_input_tokens: scenario.usage.cacheReadTokens,
          cache_creation_input_tokens: scenario.usage.cacheWriteTokens,
        },
      },
    },
    ...scenario.blocks.flatMap(blockEvents),
    {
      type: "message_delta",
      delta: {
        stop_reason: scenario.stopReason,
        stop_sequence: null,
        stop_details: stopDetails,
        container: null,
      },
      usage: {
        output_tokens: scenario.usage.outputTokens,
        input_tokens: null,
        cache_read_input_tokens: null,
        cache_creation_input_tokens: null,
        iterations: null,
      },
      context_management: null,
    },
    { type: "message_stop" },
  ];
}

export function toSseText(events: readonly SseEvent[]): string {
  return events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join("");
}
