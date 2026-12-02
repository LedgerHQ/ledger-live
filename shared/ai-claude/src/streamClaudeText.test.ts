import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { anthropicSseEvents, toSseText, type SseScenario } from "./internals/anthropicSse.mock";
import { ClaudeClientError, streamClaudeText, type ClaudeTextRequest } from "./index";

const MESSAGES_URL = "https://api.anthropic.com/v1/messages";
const API_KEY = "sk-ant-api03-integration-test-key-0123456789abcdefghij";
const HIDDEN_SERVER_TEXT = "server detail that must never reach the caller";

const endpoints = {
  messages: jest.fn<Response | Promise<Response>, [{ request: Request }]>(),
};
const server = setupServer();

const completeScenario: SseScenario = {
  model: "claude-opus-5-5",
  blocks: [{ type: "thinking" }, { type: "text", deltas: ["The device", " answered OK."] }],
  stopReason: "end_turn",
  stopDetails: null,
  usage: { inputTokens: 120, outputTokens: 42, cacheReadTokens: 100, cacheWriteTokens: 20 },
};

const sseResponse = (
  scenario: SseScenario,
  headers: Record<string, string> = { "request-id": "req_stream" },
) =>
  new HttpResponse(toSseText(anthropicSseEvents(scenario)), {
    headers: { "content-type": "text/event-stream", ...headers },
  });

const errorResponse = (status: number, type: string) =>
  HttpResponse.json(
    { type: "error", error: { type, message: HIDDEN_SERVER_TEXT }, request_id: "req_error" },
    { status, headers: { "request-id": "req_error", "x-should-retry": "false" } },
  );

const textRequest = (overrides: Partial<ClaudeTextRequest> = {}): ClaudeTextRequest => ({
  apiKey: API_KEY,
  system: ["Static system part", "Per request system part"],
  prompt: "<selection>{}</selection> Explain this exchange",
  effort: "high",
  onText: jest.fn(),
  ...overrides,
});

const rejectionOf = (request: ClaudeTextRequest) =>
  streamClaudeText(request).then(
    () => {
      throw new Error("streamClaudeText resolved");
    },
    (error: unknown) => error,
  );

const deleteAnthropicEnv = () => {
  for (const name of Object.keys(process.env)) {
    if (name.startsWith("ANTHROPIC_")) delete process.env[name];
  }
};

describe("streamClaudeText", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));

  beforeEach(() => {
    deleteAnthropicEnv();
    endpoints.messages.mockReset().mockImplementation(() => sseResponse(completeScenario));
    server.use(http.post(MESSAGES_URL, endpoints.messages));
  });

  afterEach(() => server.resetHandlers());

  afterAll(() => {
    server.close();
    deleteAnthropicEnv();
  });

  describe("request", () => {
    it("should send the key as a bearer token with the browser, version and beta headers", async () => {
      await streamClaudeText(textRequest());

      const { headers } = endpoints.messages.mock.calls[0][0].request;
      expect(headers.get("authorization")).toBe(`Bearer ${API_KEY}`);
      expect(headers.get("x-api-key")).toBeNull();
      expect(headers.get("anthropic-dangerous-direct-browser-access")).toBe("true");
      expect(headers.get("anthropic-version")).toBe("2026-10-21");
      expect(headers.get("anthropic-beta")).toBe("server-side-fallback-2026-07-01");
    });

    it("should send the exact streaming body with the first system part cached", async () => {
      await streamClaudeText(textRequest({ effort: "max" }));

      expect(await endpoints.messages.mock.calls[0][0].request.json()).toStrictEqual({
        model: "claude-opus-5-5",
        max_tokens: 64000,
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: "max" },
        system: [
          { type: "text", text: "Static system part", cache_control: { type: "ephemeral" } },
          { type: "text", text: "Per request system part" },
        ],
        messages: [{ role: "user", content: "<selection>{}</selection> Explain this exchange" }],
        stream: true,
      });
    });

    it("should send a single cached system block when the request has one system part", async () => {
      await streamClaudeText(textRequest({ system: ["Static system part"] }));

      const body = await endpoints.messages.mock.calls[0][0].request.json();
      expect(body.system).toStrictEqual([
        { type: "text", text: "Static system part", cache_control: { type: "ephemeral" } },
      ]);
    });

    it("should ignore the base URL and the credentials set in the environment", async () => {
      process.env.ANTHROPIC_BASE_URL = "https://claude-proxy.invalid";
      process.env.ANTHROPIC_API_KEY = "sk-ant-api03-environment-key";
      process.env.ANTHROPIC_AUTH_TOKEN = "environment-token";

      const result = await streamClaudeText(textRequest());

      expect(result.status).toBe("complete");
      expect(endpoints.messages).toHaveBeenCalledTimes(1);
      const { headers } = endpoints.messages.mock.calls[0][0].request;
      expect(headers.get("authorization")).toBe(`Bearer ${API_KEY}`);
    });
  });

  describe("streaming", () => {
    it("should pass every text delta to onText in order and resolve with the complete answer", async () => {
      const onText = jest.fn();

      const result = await streamClaudeText(textRequest({ onText }));

      expect(onText.mock.calls).toStrictEqual([["The device"], [" answered OK."]]);
      expect(result).toStrictEqual({
        status: "complete",
        text: "The device answered OK.",
        model: "claude-opus-5-5",
        refusalCategory: null,
        requestId: "req_stream",
        usage: { inputTokens: 120, outputTokens: 42, cacheReadTokens: 100, cacheWriteTokens: 20 },
      });
    });

    it("should resolve with a null request id when the API sends none", async () => {
      endpoints.messages.mockImplementation(() => sseResponse(completeScenario, {}));

      const result = await streamClaudeText(textRequest());

      expect(result.status).toBe("complete");
      expect(result.requestId).toBeNull();
    });

    it("should map missing cache counters to zero", async () => {
      endpoints.messages.mockImplementation(() =>
        sseResponse({
          ...completeScenario,
          usage: { inputTokens: 7, outputTokens: 3, cacheReadTokens: null, cacheWriteTokens: null },
        }),
      );

      const { usage } = await streamClaudeText(textRequest());

      expect(usage).toStrictEqual({
        inputTokens: 7,
        outputTokens: 3,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
      });
    });

    it("should report a server-side fallback and resolve with the fallback model", async () => {
      endpoints.messages.mockImplementation(() =>
        sseResponse({
          ...completeScenario,
          blocks: [
            { type: "text", deltas: ["Partial"] },
            { type: "fallback", fromModel: "claude-opus-5-5", toModel: "claude-opus-5" },
            { type: "text", deltas: [" continued"] },
          ],
        }),
      );
      const onText = jest.fn();
      const onFallback = jest.fn();

      const result = await streamClaudeText(textRequest({ onText, onFallback }));

      expect(onFallback.mock.calls).toStrictEqual([
        [{ fromModel: "claude-opus-5-5", toModel: "claude-opus-5" }],
      ]);
      expect(onText.mock.calls).toStrictEqual([["Partial"], [" continued"]]);
      expect(result.model).toBe("claude-opus-5");
      expect(result.text).toBe("Partial continued");
    });

    it("should complete a fallback when the caller gave no onFallback", async () => {
      endpoints.messages.mockImplementation(() =>
        sseResponse({
          ...completeScenario,
          blocks: [
            { type: "fallback", fromModel: "claude-opus-5-5", toModel: "claude-opus-5" },
            { type: "text", deltas: ["Served"] },
          ],
        }),
      );

      const result = await streamClaudeText(textRequest());

      expect(result.status).toBe("complete");
      expect(result.model).toBe("claude-opus-5");
    });
  });

  describe("stop reasons", () => {
    it("should discard the partial text and return the category of a refusal", async () => {
      endpoints.messages.mockImplementation(() =>
        sseResponse({
          ...completeScenario,
          stopReason: "refusal",
          stopDetails: { category: "cyber" },
        }),
      );
      const onText = jest.fn();

      const result = await streamClaudeText(textRequest({ onText }));

      expect(onText).toHaveBeenCalled();
      expect(result.status).toBe("refused");
      expect(result.text).toBe("");
      expect(result.refusalCategory).toBe("cyber");
    });

    it("should return a null category for a refusal without stop details", async () => {
      endpoints.messages.mockImplementation(() =>
        sseResponse({ ...completeScenario, stopReason: "refusal", stopDetails: null }),
      );

      const result = await streamClaudeText(textRequest());

      expect(result.status).toBe("refused");
      expect(result.refusalCategory).toBeNull();
    });

    it.each([
      ["max_tokens", "truncated"],
      ["model_context_window_exceeded", "context-exceeded"],
      ["stop_sequence", "complete"],
      ["pause_turn", "incomplete"],
    ] as const)(
      "should map the %s stop reason to %s and keep the text",
      async (stopReason, status) => {
        endpoints.messages.mockImplementation(() =>
          sseResponse({ ...completeScenario, stopReason }),
        );

        const result = await streamClaudeText(textRequest());

        expect(result.status).toBe(status);
        expect(result.text).toBe("The device answered OK.");
        expect(result.refusalCategory).toBeNull();
      },
    );
  });

  describe("errors", () => {
    it.each([
      [400, "invalid_request_error", "bad-request"],
      [401, "authentication_error", "unauthorized"],
      [402, "billing_error", "billing"],
      [403, "permission_error", "forbidden"],
      [404, "not_found_error", "not-found"],
      [413, "request_too_large", "too-large"],
      [422, "invalid_request_error", "unknown"],
      [429, "rate_limit_error", "rate-limited"],
      [500, "api_error", "server"],
      [529, "overloaded_error", "overloaded"],
    ] as const)(
      "should reject a %s %s response as a %s ClaudeClientError carrying only the status and request id",
      async (status, type, kind) => {
        endpoints.messages.mockImplementation(() => errorResponse(status, type));

        const error = await rejectionOf(textRequest());

        expect(error).toBeInstanceOf(ClaudeClientError);
        expect(error).toMatchObject({ kind, status, requestId: "req_error" });
        expect(error).not.toHaveProperty("cause");
        expect(endpoints.messages).toHaveBeenCalledTimes(1);
        for (const text of [String(error), (error as Error).message, JSON.stringify(error)]) {
          expect(text).not.toContain(API_KEY);
          expect(text).not.toContain(HIDDEN_SERVER_TEXT);
        }
      },
    );

    it("should retry an overloaded response and resolve with the next answer", async () => {
      const bodylessSoMswLetsTheSdkCancelIt = null;
      endpoints.messages.mockImplementationOnce(
        () =>
          new HttpResponse(bodylessSoMswLetsTheSdkCancelIt, {
            status: 529,
            headers: { "retry-after-ms": "1" },
          }),
      );

      const result = await streamClaudeText(textRequest());

      expect(endpoints.messages).toHaveBeenCalledTimes(2);
      expect(result.status).toBe("complete");
    });

    it("should reject as a network error after the retries when the API cannot be reached", async () => {
      endpoints.messages.mockImplementation(() => HttpResponse.error());

      const error = await rejectionOf(textRequest());

      expect(error).toMatchObject({ kind: "network", status: null, requestId: null });
      expect(endpoints.messages).toHaveBeenCalledTimes(3);
      expect(JSON.stringify(error)).not.toContain(API_KEY);
      expect(String(error)).not.toContain(API_KEY);
    });

    it("should reject as aborted when the caller aborts after the first delta", async () => {
      const controller = new AbortController();
      const firstDeltaEvents = anthropicSseEvents({
        ...completeScenario,
        blocks: [{ type: "text", deltas: ["First"] }],
      }).slice(0, 3);
      endpoints.messages.mockImplementation(
        ({ request }) =>
          new HttpResponse(
            new ReadableStream<Uint8Array>({
              start(stream) {
                stream.enqueue(new TextEncoder().encode(toSseText(firstDeltaEvents)));
                request.signal.addEventListener("abort", () => stream.error(request.signal.reason));
              },
            }),
            { headers: { "content-type": "text/event-stream", "request-id": "req_stream" } },
          ),
      );
      const onText = jest.fn(() => controller.abort());

      const error = await rejectionOf(textRequest({ signal: controller.signal, onText }));

      expect(onText.mock.calls).toStrictEqual([["First"]]);
      expect(error).toMatchObject({ kind: "aborted", status: null, requestId: null });
      expect(String(error)).not.toContain(API_KEY);
    });

    it("should reject as aborted without calling the API when the signal is already aborted", async () => {
      const error = await rejectionOf(textRequest({ signal: AbortSignal.abort() }));

      expect(error).toMatchObject({ kind: "aborted" });
      expect(endpoints.messages).not.toHaveBeenCalled();
    });

    it.each([
      ["an empty key", { apiKey: "" }],
      ["a key with whitespace", { apiKey: `${API_KEY} ` }],
      ["no system part", { system: [] as unknown as ClaudeTextRequest["system"] }],
      ["a blank system part", { system: ["Static system part", "  "] as const }],
      ["three system parts", { system: ["a", "b", "c"] as unknown as ClaudeTextRequest["system"] }],
      ["a blank prompt", { prompt: " \n" }],
    ])("should reject %s as an invalid request before any network call", async (_, overrides) => {
      const error = await rejectionOf(textRequest(overrides));

      expect(error).toBeInstanceOf(ClaudeClientError);
      expect(error).toMatchObject({ kind: "invalid-request", status: null, requestId: null });
      expect(String(error)).not.toContain(API_KEY);
      expect(JSON.stringify(error)).not.toContain(API_KEY);
      expect(endpoints.messages).not.toHaveBeenCalled();
    });
  });

  describe("logging", () => {
    const consoleMethods = ["log", "info", "warn", "error", "debug"] as const;

    it("should write nothing to the console when ANTHROPIC_LOG asks for debug logs", async () => {
      process.env.ANTHROPIC_LOG = "debug";
      const spies = consoleMethods.map(method =>
        jest.spyOn(console, method).mockImplementation(() => undefined),
      );
      endpoints.messages.mockImplementationOnce(() => errorResponse(500, "api_error"));

      try {
        await rejectionOf(textRequest());
        await streamClaudeText(textRequest());

        for (const spy of spies) expect(spy).not.toHaveBeenCalled();
      } finally {
        for (const spy of spies) spy.mockRestore();
      }
    });
  });
});
