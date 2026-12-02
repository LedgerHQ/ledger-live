import { ClaudeClientError } from "../errors";
import { loadSdk, type Sdk } from "./loadSdk";
import { toClaudeClientError } from "./toClaudeClientError";

const HIDDEN_DETAIL = "detail that must never reach the caller";

describe("toClaudeClientError", () => {
  let sdk: Sdk;

  beforeAll(async () => {
    sdk = await loadSdk();
  });

  it("should map a connection timeout to a timeout error without status or request id", () => {
    const error = toClaudeClientError(new sdk.APIConnectionTimeoutError(), sdk);

    expect(error).toBeInstanceOf(ClaudeClientError);
    expect(error).toMatchObject({ kind: "timeout", status: null, requestId: null });
  });

  it("should map an API error of an unmapped status to unknown and keep its status and request id", () => {
    const apiError = new sdk.APIError(
      409,
      { type: "error", error: { type: "conflict_error", message: HIDDEN_DETAIL } },
      undefined,
      new Headers({ "request-id": "req_conflict" }),
    );

    const error = toClaudeClientError(apiError, sdk);

    expect(error).toMatchObject({ kind: "unknown", status: 409, requestId: "req_conflict" });
    expect(String(error)).not.toContain(HIDDEN_DETAIL);
  });

  it.each([
    ["an SDK error that is not an API error", () => new sdk.AnthropicError(HIDDEN_DETAIL)],
    ["a plain error", () => new Error(HIDDEN_DETAIL)],
    ["a thrown string", () => HIDDEN_DETAIL],
  ])("should map %s to an unknown error that drops its detail", (_, makeError) => {
    const error = toClaudeClientError(makeError(), sdk);

    expect(error).toMatchObject({ kind: "unknown", status: null, requestId: null });
    expect(error).not.toHaveProperty("cause");
    expect(String(error)).not.toContain(HIDDEN_DETAIL);
    expect(JSON.stringify(error)).not.toContain(HIDDEN_DETAIL);
  });

  it("should map any error to unknown when the SDK could not be loaded", () => {
    const error = toClaudeClientError(new Error(HIDDEN_DETAIL), undefined);

    expect(error).toMatchObject({ kind: "unknown", status: null, requestId: null });
    expect(String(error)).not.toContain(HIDDEN_DETAIL);
  });
});
