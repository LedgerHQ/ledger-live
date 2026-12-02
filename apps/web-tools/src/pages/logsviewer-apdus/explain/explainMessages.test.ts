import type { ClaudeErrorKind, ClaudeTextResult } from "@shared/ai-claude";
import { decodeApduLogs } from "../decode";
import { asDesktopExport } from "../fixtures/logBuilders";
import { DECODE_DEPS_FIXTURE } from "../fixtures/registryFixture";
import { desktopEthereumSignRejected } from "../fixtures/scenarios";
import {
  EMPTY_SELECTION_TEXT,
  blockedText,
  editBlockedText,
  errorNotice,
  errorText,
  keyErrorText,
  keyScope,
  noteLines,
  outcomeNotice,
  requestFacts,
  selectionSummary,
  servedFacts,
  stoppedNotice,
} from "./explainMessages";
import type { PreparedRequest } from "./redaction/types";

const RESULT: ClaudeTextResult = {
  status: "complete",
  text: "Summary",
  model: "claude-opus-5-5",
  refusalCategory: null,
  requestId: "req_1",
  usage: { inputTokens: 1200, outputTokens: 340, cacheReadTokens: 900, cacheWriteTokens: 15 },
};

const REQUEST: PreparedRequest = {
  system: ["Part one"],
  prompt: "<selection>\n{}\n</selection>",
  copyText: "copy",
  exchanges: 8,
  items: 5,
  omittedItems: 0,
  chars: 1001,
};

const { groups } = decodeApduLogs(
  asDesktopExport(desktopEthereumSignRejected),
  DECODE_DEPS_FIXTURE,
);

const ZDR_UNAUTHORIZED =
  "Anthropic refused this key. It may be invalid or revoked, or your organization has Zero Data Retention or the Compliance API enabled, which blocks API calls made directly from a browser (401 'CORS requests are not allowed for this Organization'). Use Copy redacted prompt instead.";
const ZDR_NETWORK =
  "Could not reach api.anthropic.com. You may be offline, a proxy may block it, or the browser may have hidden a cross-origin refusal, for example for Zero Data Retention organizations. Use Copy redacted prompt instead.";

describe("errorText", () => {
  it.each<[ClaudeErrorKind, string]>([
    ["unauthorized", ZDR_UNAUTHORIZED],
    ["network", ZDR_NETWORK],
    ["rate-limited", "Anthropic is busy, try again in a minute"],
    ["overloaded", "Anthropic is busy, try again in a minute"],
    ["too-large", "Select fewer exchanges"],
    ["billing", "Check your Anthropic plan and spend limit"],
    ["timeout", "The request timed out"],
    ["invalid-request", "Could not build the request"],
    ["aborted", "Stopped"],
    ["forbidden", "Anthropic returned an error (request req_9)"],
    ["not-found", "Anthropic returned an error (request req_9)"],
    ["bad-request", "Anthropic returned an error (request req_9)"],
    ["server", "Anthropic returned an error (request req_9)"],
    ["unknown", "Anthropic returned an error (request req_9)"],
  ])("should give the fixed text of a %s error", (kind, text) => {
    expect(errorText(kind, "req_9")).toBe(text);
  });

  it("should leave the request id out when Anthropic gave none", () => {
    expect(errorText("server", null)).toBe("Anthropic returned an error");
  });
});

describe("errorNotice", () => {
  it("should show an aborted request as stopped", () => {
    expect(errorNotice("aborted", null)).toEqual({ appearance: "info", title: "Stopped" });
    expect(stoppedNotice()).toEqual({ appearance: "info", title: "Stopped" });
  });

  it("should show any other kind as an error", () => {
    expect(errorNotice("timeout", null)).toEqual({
      appearance: "error",
      title: "The request timed out",
    });
  });
});

describe("outcomeNotice", () => {
  it("should say nothing when the answer is complete", () => {
    expect(outcomeNotice(RESULT)).toBeNull();
  });

  it("should name the refusal category when Claude gives one", () => {
    expect(
      outcomeNotice({ ...RESULT, status: "refused", text: "", refusalCategory: "cyber" }),
    ).toEqual({ appearance: "warning", title: "Claude declined this request (cyber)" });
    expect(outcomeNotice({ ...RESULT, status: "refused", text: "" })).toEqual({
      appearance: "warning",
      title: "Claude declined this request",
    });
  });

  it.each([
    ["truncated", "The answer hit the length limit"],
    ["context-exceeded", "Select fewer exchanges"],
    ["incomplete", "The answer stopped before it was complete"],
  ] as const)("should warn when the answer is %s", (status, title) => {
    expect(outcomeNotice({ ...RESULT, status })).toEqual({ appearance: "warning", title });
  });
});

describe("editBlockedText", () => {
  it("should word each reason an edited prompt can be refused for", () => {
    expect(editBlockedText("empty-edit")).toBe("Not sent: a part of the prompt is empty");
    expect(editBlockedText("too-large")).toBe(
      "Not sent: the edited prompt is too large, shorten it",
    );
    expect(editBlockedText("leak-scan")).toBe(
      "Not sent: the leak scan found a value that may be sensitive",
    );
  });
});

describe("blockedText", () => {
  it.each([
    ["empty", "Not sent: the selection has no exchange to explain"],
    [
      "unsupported",
      "Not sent: this browser cannot redact the selection, because Web Crypto is only available on https or localhost",
    ],
    ["internal", "Not sent: the redaction failed"],
    ["leak-scan", "Not sent: the leak scan found a value that may be sensitive"],
    ["too-large", "Not sent: the selection is too large, select fewer exchanges"],
  ] as const)("should explain why nothing is sent when the reason is %s", (reason, text) => {
    expect(blockedText(reason)).toBe(text);
  });
});

describe("keyErrorText", () => {
  it("should refuse admin keys and malformed keys with fixed texts", () => {
    expect(keyErrorText("admin-key")).toBe(
      "Admin API keys are refused: use a regular API key with a spend limit",
    );
    expect(keyErrorText("invalid-format")).toBe(
      "This is not an Anthropic API key: it starts with sk-ant- and has no spaces",
    );
  });
});

describe("noteLines", () => {
  it("should list nothing when every exchange was decoded", () => {
    expect(noteLines({ lengthsOnly: 0, blocked: [], truncated: null })).toEqual([]);
  });

  it("should list lengths-only exchanges, blocked commands and the truncation", () => {
    expect(
      noteLines({
        lengthsOnly: 3,
        blocked: [
          { reason: "Contacts", count: 1 },
          { reason: "DeviceName", count: 1 },
        ],
        truncated: { omittedItems: 12, omittedExchanges: 30 },
      }),
    ).toEqual([
      "3 exchanges had no tracked app: lengths only",
      "2 commands blocked: Contacts, DeviceName",
      "12 items (30 exchanges) left out: at most 40 items are sent per request",
    ]);
  });
});

describe("requestFacts", () => {
  it("should disclose the model, effort, limits, endpoint, fallbacks and size", () => {
    expect(requestFacts(REQUEST)).toEqual([
      { label: "Model", value: "claude-opus-5-5" },
      { label: "Effort", value: "high" },
      { label: "Max tokens", value: "64000" },
      { label: "Endpoint", value: "api.anthropic.com" },
      { label: "Server-side fallbacks", value: "on" },
      { label: "Size", value: "1001 characters, about 251 tokens" },
      { label: "Selection", value: "5 items, 8 exchanges" },
    ]);
  });
});

describe("servedFacts", () => {
  it("should give the served model, the usage and the request id", () => {
    expect(servedFacts(RESULT)).toEqual([
      { label: "Model", value: "claude-opus-5-5" },
      { label: "Usage", value: "1200 input, 340 output, 900 cache read, 15 cache write tokens" },
      { label: "Request id", value: "req_1" },
    ]);
  });

  it("should flag a fallback model and a missing request id", () => {
    expect(servedFacts({ ...RESULT, model: "claude-sonnet-5", requestId: null })).toEqual([
      { label: "Model", value: "claude-sonnet-5 (served by a fallback model)" },
      { label: "Usage", value: "1200 input, 340 output, 900 cache read, 15 cache write tokens" },
      { label: "Request id", value: "none" },
    ]);
  });
});

describe("keyScope", () => {
  it("should say the key lives in memory when it is not remembered", () => {
    expect(
      keyScope({ hasKey: true, masked: "sk-ant-ap…", remembered: false, expiresAt: null }),
    ).toBe("(memory, this page)");
  });

  it("should give the local expiry time of a remembered key", () => {
    const expiresAt = new Date(2026, 10, 25, 9, 5).getTime();
    expect(keyScope({ hasKey: true, masked: "sk-ant-ap…", remembered: true, expiresAt })).toBe(
      "(this tab until 09:05)",
    );
  });
});

describe("selectionSummary", () => {
  it("should invite a selection when nothing is selected", () => {
    expect(selectionSummary([])).toEqual({
      summary: EMPTY_SELECTION_TEXT,
      explainLabel: "Explain this exchange",
      canExplain: false,
    });
  });

  it("should offer to explain a single selected item", () => {
    expect(selectionSummary([groups[0]])).toEqual({
      summary: "1 item, 2 exchanges selected",
      explainLabel: "Explain this exchange",
      canExplain: true,
    });
  });

  it("should count the items and exchanges of a multiple selection", () => {
    expect(selectionSummary([groups[1], groups[4]])).toEqual({
      summary: "2 items, 4 exchanges selected",
      explainLabel: "Explain 2 selected",
      canExplain: true,
    });
  });
});
