# @shared/ai-claude

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Streams a Claude text answer from the browser with an API key the user types at runtime. It owns
the `@anthropic-ai/sdk` dependency (pinned exactly) and exposes no SDK type, so callers deal only
with strings, callbacks and a typed error.

## Exports

| Export | What it is |
| --- | --- |
| `streamClaudeText(request)` | Sends one request and resolves with `{ status, text, model, refusalCategory, requestId, usage }`. `request` takes `apiKey`, `system` (one or two parts), `prompt`, `effort`, an optional `signal`, `onText(delta)` and an optional `onFallback({ fromModel, toModel })`. |
| `describeClaudeRequest()` | `{ model, maxOutputTokens, host, serverSideFallbacks }`, read from the request a call builds, with no SDK code. Show these facts instead of copying them, so a disclosure cannot drift from what is sent. |
| `ClaudeClientError` | Every failure. It carries `kind`, `status` and `requestId`, with a fixed message per kind: never the SDK message, the response body or a `cause`. |
| `ClaudeTextRequest`, `ClaudeTextResult`, `ClaudeTextStatus`, `ClaudeEffort`, `ClaudeErrorKind`, `ClaudeRequestFacts`, … | Types of the above. |

`status` is checked before the text: `refused` discards the partial text and returns the refusal
category; `truncated`, `context-exceeded` and `incomplete` keep it.

## What a call sends

- `claude-opus-5-5`, adaptive thinking, the caller's `effort`, `max_tokens` 64000, streamed and
  read with `finalMessage()`. The first system part is cached (`cache_control: ephemeral`).
- **Server-side fallbacks are on by default** (`server-side-fallback-2026-07-01` beta,
  `fallbacks: "default"`). When the API switches model mid-answer, `onFallback` is called and the
  result's `model` names the model that finished. Consumers must tell their users.
- One SDK client per call, dropped when the call ends: the SDK keeps the key on a public field.
- `baseURL` is pinned to `https://api.anthropic.com`, so `ANTHROPIC_BASE_URL` is ignored. The key
  is passed explicitly, so no credential is read from the environment.
- Logging is off (`logLevel: "off"`: debug logs print request bodies) and OpenTelemetry is off.
- Two retries, a 10-minute timeout per attempt.

## Browser use

- The SDK refuses to run in a browser unless `dangerouslyAllowBrowser` is set. This package sets
  it, which also makes the SDK send the `anthropic-dangerous-direct-browser-access: true` header.
- A call from a web page to `api.anthropic.com` is cross-origin, so it works only while the API
  accepts CORS requests for that key. Nothing in the SDK can check this: only a live call shows it.
- Organisations with Zero Data Retention or the Compliance API get a 401 on browser calls, which
  surfaces as kind `unauthorized`. This comes from the design review, not from the SDK, and needs
  the same live check.
- Never compile a key into a bundle: the caller passes a key the user typed.
- The SDK is loaded with `import()`, so a bundler puts it in its own chunk, fetched on the first
  call. The SDK README lists jsdom as unsupported: a consumer's jsdom tests never run SDK code
  unless they call `streamClaudeText`.

## Error kinds

| Kind | Cause |
| --- | --- |
| `invalid-request` | Empty or whitespace key, zero or more than two system parts, a blank part or prompt. Thrown before the SDK loads. |
| `aborted`, `timeout`, `network` | Caller abort, request timeout, unreachable API (after retries). |
| `unauthorized`, `forbidden`, `billing`, `not-found`, `too-large`, `rate-limited` | 401, 403, 402, 404, 413, 429. |
| `overloaded`, `server`, `bad-request` | 529, other 5xx, 400. |
| `unknown` | Any other status or failure, including a failed SDK chunk load. |

## Consumers

- `apps/web-tools`: "Explain this exchange" in the Logs Viewer APDUs tab.

## Tests

`src/streamClaudeText.test.ts` is the package's integration test: the real SDK in the node
environment, with the API faked by MSW (`onUnhandledRequest: "error"`). `jest --coverage` enforces
100% coverage.
