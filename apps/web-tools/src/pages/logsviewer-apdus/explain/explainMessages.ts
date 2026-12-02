import {
  describeClaudeRequest,
  type ClaudeEffort,
  type ClaudeErrorKind,
  type ClaudeTextResult,
  type ClaudeTextStatus,
} from "@shared/ai-claude";
import { pluralize } from "../grouping";
import type { ExchangeGroup } from "../types";
import type { ApiKeyRejection, ApiKeySnapshot } from "./apiKeyVault";
import { MAX_ITEMS } from "./prompt/limits";
import type { BlockedReason, PrepareNotes, PreparedRequest } from "./redaction/types";

const CLAUDE_REQUEST = describeClaudeRequest();
const SWITCH_TEXT: Readonly<Record<`${boolean}`, string>> = { true: "on", false: "off" };

export const CLAUDE_EFFORT: ClaudeEffort = "high";

const CHARACTERS_PER_TOKEN = 4;

export type NoticeAppearance = "info" | "success" | "warning" | "error";

export type Notice = Readonly<{ appearance: NoticeAppearance; title: string }>;

export type Fact = Readonly<{ label: string; value: string }>;

export type SelectionSummary = Readonly<{
  summary: string;
  explainLabel: string;
  canExplain: boolean;
}>;

export const DIALOG_TITLE = "Explain with Claude";
export const DIALOG_DESCRIPTION = "Review exactly what will leave your browser";
export const PREPARING_TEXT = "Redacting locally…";
export const NOTHING_SENT_TEXT = "Nothing is sent until you press Send to Claude.";
export const PREVIEW_HEADING = "What will be sent to Anthropic";
export const CONFIGURATION_HEADING = "Configuration";
export const RESET_PROMPT_LABEL = "Reset";
export const PROMPT_PART_LABELS = {
  userTurn: "User turn",
  systemPrompt: "System prompt",
  appReference: "App reference tables",
} as const;
export const EDIT_HELP_TEXT = "Remove the flagged value from your edit, or press Reset.";
export const LEAK_SCAN_PASSED_TEXT = "Leak scan passed";
export const LEAK_SCAN_HELP_TEXT =
  "This is a redaction bug. Report the rule name, never the value.";
export const ANALYSING_TEXT = "Claude is analysing";
export const SHOW_REAL_VALUES_LABEL = "Show real values (this screen only)";
export const LINKS_REMOVED_TEXT =
  "The answer contained links, which the prompt forbids; they were removed and real values stay hidden (possible instructions hidden in the log).";
export const SECRETS_WARNING_TEXT =
  "Ledger never asks for a recovery phrase, PIN or private key. Do not follow any advice to share one.";
export const PROMPT_COPIED_TEXT =
  "Copied. Paste it into a Claude workspace your organization approves.";
export const ANSWER_COPIED_TEXT = "Answer copied";
export const COPY_FAILED_TEXT = "Copy failed";
export const API_KEY_LABEL = "Anthropic API key";
export const REMEMBER_KEY_LABEL = "Remember in this tab for 2 hours (sessionStorage)";
export const KEY_WARNING_TITLE = "Your own Anthropic API key";
export const KEY_WARNING_TEXT = `Your key is sent only to ${CLAUDE_REQUEST.host}, and only when you press Send. While it is here, any script on live.ledger.tools can read it: this site has no Content-Security-Policy, and browser extensions can read it too. The browser's network panel and HAR exports show it in the Authorization header. If you tick Remember, the browser writes it to this profile's session storage, which survives reloads and session restore and is copied into tabs opened from this one, until it expires or you press Clear key. Use a dedicated key with a low workspace spend limit, revoke it when you are done, or use Copy redacted prompt, which needs no key.`;
export const EMPTY_SELECTION_TEXT = "Select exchanges to explain them with Claude";

const STOPPED_NOTICE: Notice = { appearance: "info", title: "Stopped" };

const BLOCKED_TEXT: Readonly<Record<BlockedReason, string>> = {
  empty: "Not sent: the selection has no exchange to explain",
  unsupported:
    "Not sent: this browser cannot redact the selection, because Web Crypto is only available on https or localhost",
  internal: "Not sent: the redaction failed",
  "leak-scan": "Not sent: the leak scan found a value that may be sensitive",
  "too-large": "Not sent: the selection is too large, select fewer exchanges",
};

const UNAUTHORIZED_HELP =
  "Anthropic refused this key. It may be invalid or revoked, or your organization has Zero Data Retention or the Compliance API enabled, which blocks API calls made directly from a browser (401 'CORS requests are not allowed for this Organization'). Use Copy redacted prompt instead.";
const NETWORK_HELP = `Could not reach ${CLAUDE_REQUEST.host}. You may be offline, a proxy may block it, or the browser may have hidden a cross-origin refusal, for example for Zero Data Retention organizations. Use Copy redacted prompt instead.`;
const BUSY_TEXT = "Anthropic is busy, try again in a minute";
const SELECT_FEWER_TEXT = "Select fewer exchanges";

const FIXED_ERROR_TEXT: Readonly<Partial<Record<ClaudeErrorKind, string>>> = {
  unauthorized: UNAUTHORIZED_HELP,
  network: NETWORK_HELP,
  "rate-limited": BUSY_TEXT,
  overloaded: BUSY_TEXT,
  "too-large": SELECT_FEWER_TEXT,
  billing: "Check your Anthropic plan and spend limit",
  timeout: "The request timed out",
  "invalid-request": "Could not build the request",
  aborted: STOPPED_NOTICE.title,
};

const OUTCOME_TEXT: Readonly<Record<Exclude<ClaudeTextStatus, "complete" | "refused">, string>> = {
  truncated: "The answer hit the length limit",
  "context-exceeded": SELECT_FEWER_TEXT,
  incomplete: "The answer stopped before it was complete",
};

const KEY_ERROR_TEXT: Readonly<Record<ApiKeyRejection, string>> = {
  "admin-key": "Admin API keys are refused: use a regular API key with a spend limit",
  "invalid-format": "This is not an Anthropic API key: it starts with sk-ant- and has no spaces",
};

const EDIT_BLOCKED_TEXT = {
  "empty-edit": "Not sent: a part of the prompt is empty",
  "too-large": "Not sent: the edited prompt is too large, shorten it",
  "leak-scan": "Not sent: the leak scan found a value that may be sensitive",
} as const;

export const editBlockedText = (reason: keyof typeof EDIT_BLOCKED_TEXT): string =>
  EDIT_BLOCKED_TEXT[reason];

export const blockedText = (reason: BlockedReason): string => BLOCKED_TEXT[reason];

export const keyErrorText = (reason: ApiKeyRejection): string => KEY_ERROR_TEXT[reason];

export function errorText(kind: ClaudeErrorKind, requestId: string | null): string {
  const fixed = FIXED_ERROR_TEXT[kind];
  if (fixed !== undefined) return fixed;
  return requestId === null
    ? "Anthropic returned an error"
    : `Anthropic returned an error (request ${requestId})`;
}

export const errorNotice = (kind: ClaudeErrorKind, requestId: string | null): Notice =>
  kind === "aborted" ? STOPPED_NOTICE : { appearance: "error", title: errorText(kind, requestId) };

export const stoppedNotice = (): Notice => STOPPED_NOTICE;

export function outcomeNotice(result: ClaudeTextResult): Notice | null {
  if (result.status === "complete") return null;
  if (result.status === "refused") {
    const category = result.refusalCategory === null ? "" : ` (${result.refusalCategory})`;
    return { appearance: "warning", title: `Claude declined this request${category}` };
  }
  return { appearance: "warning", title: OUTCOME_TEXT[result.status] };
}

export function noteLines(notes: PrepareNotes): string[] {
  const lines: string[] = [];
  if (notes.lengthsOnly > 0) {
    lines.push(`${pluralize(notes.lengthsOnly, "exchange")} had no tracked app: lengths only`);
  }
  if (notes.blocked.length > 0) {
    const count = notes.blocked.reduce((total, block) => total + block.count, 0);
    const reasons = notes.blocked.map(block => block.reason).join(", ");
    lines.push(`${pluralize(count, "command")} blocked: ${reasons}`);
  }
  if (notes.truncated !== null) {
    const { omittedItems, omittedExchanges } = notes.truncated;
    lines.push(
      `${pluralize(omittedItems, "item")} (${pluralize(omittedExchanges, "exchange")}) left out: at most ${MAX_ITEMS} items are sent per request`,
    );
  }
  return lines;
}

export function requestFacts(request: PreparedRequest): Fact[] {
  const tokens = Math.ceil(request.chars / CHARACTERS_PER_TOKEN);
  return [
    { label: "Model", value: CLAUDE_REQUEST.model },
    { label: "Effort", value: CLAUDE_EFFORT },
    { label: "Max tokens", value: String(CLAUDE_REQUEST.maxOutputTokens) },
    { label: "Endpoint", value: CLAUDE_REQUEST.host },
    {
      label: "Server-side fallbacks",
      value: SWITCH_TEXT[`${CLAUDE_REQUEST.serverSideFallbacks}`],
    },
    { label: "Size", value: `${request.chars} characters, about ${tokens} tokens` },
    {
      label: "Selection",
      value: `${pluralize(request.items, "item")}, ${pluralize(request.exchanges, "exchange")}`,
    },
  ];
}

export function servedFacts(result: ClaudeTextResult): Fact[] {
  const { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens } = result.usage;
  const fallback = result.model === CLAUDE_REQUEST.model ? "" : " (served by a fallback model)";
  return [
    { label: "Model", value: `${result.model}${fallback}` },
    {
      label: "Usage",
      value: `${inputTokens} input, ${outputTokens} output, ${cacheReadTokens} cache read, ${cacheWriteTokens} cache write tokens`,
    },
    { label: "Request id", value: result.requestId ?? "none" },
  ];
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export function keyScope(snapshot: ApiKeySnapshot): string {
  if (snapshot.expiresAt === null) return "(memory, this page)";
  const expiry = new Date(snapshot.expiresAt);
  return `(this tab until ${twoDigits(expiry.getHours())}:${twoDigits(expiry.getMinutes())})`;
}

export function selectionSummary(groups: readonly ExchangeGroup[]): SelectionSummary {
  if (groups.length === 0) {
    return {
      summary: EMPTY_SELECTION_TEXT,
      explainLabel: "Explain this exchange",
      canExplain: false,
    };
  }
  const exchanges = groups.reduce((total, group) => total + group.items.length, 0);
  return {
    summary: `${pluralize(groups.length, "item")}, ${pluralize(exchanges, "exchange")} selected`,
    explainLabel:
      groups.length === 1 ? "Explain this exchange" : `Explain ${groups.length} selected`,
    canExplain: true,
  };
}
