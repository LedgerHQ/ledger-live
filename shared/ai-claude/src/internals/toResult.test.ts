import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";
import { toResult } from "./toResult";

const betaMessage = (overrides: Partial<BetaMessage> = {}): BetaMessage => ({
  id: "msg_unit",
  type: "message",
  role: "assistant",
  model: "claude-opus-5-5",
  container: null,
  context_management: null,
  diagnostics: null,
  content: [
    { type: "thinking", thinking: "", signature: "thinking-signature" },
    { type: "text", text: "First ", citations: null },
    { type: "text", text: "second", citations: null },
  ],
  stop_reason: "end_turn",
  stop_sequence: null,
  stop_details: null,
  usage: {
    cache_creation: null,
    cache_creation_input_tokens: null,
    cache_read_input_tokens: null,
    fallback_credit: null,
    inference_geo: null,
    input_tokens: 5,
    iterations: null,
    output_tokens: 9,
    output_tokens_details: null,
    server_tool_use: null,
    service_tier: null,
    speed: null,
  },
  ...overrides,
});

describe("toResult", () => {
  it("should join the text blocks only and pass the request id through", () => {
    expect(toResult(betaMessage(), "req_unit")).toStrictEqual({
      status: "complete",
      text: "First second",
      model: "claude-opus-5-5",
      refusalCategory: null,
      requestId: "req_unit",
      usage: { inputTokens: 5, outputTokens: 9, cacheReadTokens: 0, cacheWriteTokens: 0 },
    });
  });

  it("should treat a message without a stop reason as incomplete", () => {
    expect(toResult(betaMessage({ stop_reason: null }), null).status).toBe("incomplete");
  });

  it("should return a null category for a refusal whose stop details name none", () => {
    const result = toResult(
      betaMessage({
        stop_reason: "refusal",
        stop_details: {
          type: "refusal",
          category: null,
          explanation: null,
          fallback_credit_token: null,
          fallback_has_prefill_claim: null,
          recommended_model: null,
        },
      }),
      null,
    );

    expect(result).toMatchObject({ status: "refused", text: "", refusalCategory: null });
  });
});
