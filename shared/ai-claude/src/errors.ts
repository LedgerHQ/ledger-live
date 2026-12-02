export type ClaudeErrorKind =
  | "invalid-request"
  | "aborted"
  | "timeout"
  | "network"
  | "unauthorized"
  | "forbidden"
  | "billing"
  | "not-found"
  | "too-large"
  | "rate-limited"
  | "overloaded"
  | "server"
  | "bad-request"
  | "unknown";

const MESSAGE_BY_KIND: Readonly<Record<ClaudeErrorKind, string>> = {
  "invalid-request":
    "The Claude request is invalid: check the API key, the system parts and the prompt",
  aborted: "The Claude request was aborted",
  timeout: "The Claude request timed out",
  network: "Could not reach the Claude API",
  unauthorized: "The Claude API refused the API key",
  forbidden: "The API key is not allowed to make this Claude request",
  billing: "The Claude API needs billing set up for this API key",
  "not-found": "The Claude API did not find the requested model or endpoint",
  "too-large": "The Claude request is too large",
  "rate-limited": "The Claude API rate limit was reached",
  overloaded: "The Claude API is overloaded",
  server: "The Claude API failed with a server error",
  "bad-request": "The Claude API rejected the request as invalid",
  unknown: "The Claude request failed",
};

export class ClaudeClientError extends Error {
  override name = "ClaudeClientError";
  readonly kind: ClaudeErrorKind;
  readonly status: number | null;
  readonly requestId: string | null;

  constructor(
    kind: ClaudeErrorKind,
    { status = null, requestId = null }: { status?: number | null; requestId?: string | null } = {},
  ) {
    super(MESSAGE_BY_KIND[kind]);
    this.kind = kind;
    this.status = status;
    this.requestId = requestId;
  }
}
