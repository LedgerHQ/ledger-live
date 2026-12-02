import { containsIdentifiers } from "@features/platform-observability-redaction";
import { printableRuns, toHex } from "./hex";
import { placeholderPattern } from "./placeholders";
import type { CanaryHit, CanaryResult, CanaryRuleId } from "./types";

export type ScanInput = Readonly<{
  copyText: string;
  selection: string;
  rawData: readonly Uint8Array[];
  declassified: readonly string[];
  staticTokens: ReadonlySet<string>;
  apiKey?: string | null;
}>;

type Scope = "copyText" | "selection";

type Masking = "placeholders" | "static";

type RuleDefinition = Readonly<{
  id: CanaryRuleId;
  scope: Scope;
  masking: Masking;
  find: (text: string) => string | null;
}>;

type MaskedTexts = Readonly<Record<Scope, Readonly<Record<Masking, string>>>>;

const MASKED_PLACEHOLDER = "[P]";
const MASKED_DECLASSIFIED = "[D]";
const MASKED_STATIC = "S";
const TOKEN = /[A-Za-z0-9_]+/g;
const TOKEN_SEPARATORS = /[\s"{}[\],]+/;
const PRINTABLE_WINDOW = 8;
const HEX_WINDOW = 12;
const MIN_ALPHANUMERIC_IN_WINDOW = 4;
const ALPHANUMERIC = /[A-Za-z0-9]/g;
const LONG_TOKEN_DIGIT = /\d/;
const LONG_TOKEN_LETTER = /[A-Za-z]/;
const EXCERPT_CHARS = 4;
const API_KEY_EXCERPT = "(api key)";

const firstMatch =
  (pattern: RegExp) =>
  (text: string): string | null =>
    pattern.exec(text)?.[0] ?? null;

function longToken(text: string): string | null {
  const tokens = text.match(/[A-Za-z0-9+/_-]{24,}={0,2}/g) ?? [];
  return (
    tokens.find(token => LONG_TOKEN_DIGIT.test(token) && LONG_TOKEN_LETTER.test(token)) ?? null
  );
}

function identifierToken(text: string): string | null {
  return (
    text.split(TOKEN_SEPARATORS).find(token => token !== "" && containsIdentifiers(token)) ?? null
  );
}

const RULES: readonly RuleDefinition[] = [
  { id: "R1", scope: "copyText", masking: "static", find: firstMatch(/[0-9A-Fa-f]{16,}/) },
  {
    id: "R2",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/(?:\b[0-9A-Fa-f]{2}[ :,.-]){7,}[0-9A-Fa-f]{2}\b/),
  },
  {
    id: "R3",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/(?:\b\d{1,3}\s*,\s*){7,}\d{1,3}\b/),
  },
  {
    id: "R4",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/(?:"\d{1,4}"\s*:\s*\d{1,3}\s*,\s*){7,}/),
  },
  { id: "R5", scope: "copyText", masking: "static", find: longToken },
  {
    id: "R6",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/[xyztuvYZUV](?:pub|prv)[1-9A-HJ-NP-Za-km-z]{8,}/),
  },
  {
    id: "R7",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/(?<![a-z0-9])[a-z]{1,83}1[02-9ac-hj-np-z]{20,}(?![a-z0-9])/i),
  },
  {
    id: "R8",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/),
  },
  {
    id: "R9",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/\b[a-z][a-z0-9+.-]{1,15}:\/\/|\bwww\./i),
  },
  {
    id: "R10",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/\/Users\/|\/home\/|\/root\/|C:\\Users\\/i),
  },
  {
    id: "R11",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i),
  },
  {
    id: "R12",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/\b(?:\d{1,3}\.){3}\d{1,3}\b/),
  },
  {
    id: "R13",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/\b(?:js|libcore|mock):\d+:[A-Za-z0-9_-]+:/),
  },
  { id: "R14", scope: "copyText", masking: "static", find: firstMatch(/\d{13,}/) },
  {
    id: "R15",
    scope: "copyText",
    masking: "static",
    find: firstMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/),
  },
  {
    id: "R16",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/sk-ant-[A-Za-z0-9_-]{6,}|\bBearer\s+\S{8,}/),
  },
  { id: "R17", scope: "copyText", masking: "static", find: identifierToken },
  { id: "R18", scope: "copyText", masking: "static", find: firstMatch(/\b0\.0\.\d{4,}\b/) },
  {
    id: "R19",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/\b[a-z0-9-]{1,63}\.(?:eth|near|sol|ton|crypto|nft)\b/i),
  },
  {
    id: "R20",
    scope: "copyText",
    masking: "placeholders",
    find: firstMatch(/[^\n\x20-\x7E]/),
  },
  { id: "R21", scope: "selection", masking: "placeholders", find: firstMatch(/[<>&]/) },
  {
    id: "R22",
    scope: "selection",
    masking: "placeholders",
    find: firstMatch(/\b(?:[a-z]{3,8}\s+){11,}[a-z]{3,8}\b/),
  },
];

const maskPlaceholders = (text: string): string =>
  text.replace(placeholderPattern(), MASKED_PLACEHOLDER);

function maskDeclassified(text: string, declassified: readonly string[]): string {
  return [...declassified]
    .sort((left, right) => right.length - left.length)
    .reduce((masked, value) => masked.split(`"${value}"`).join(`"${MASKED_DECLASSIFIED}"`), text);
}

const maskStatic = (text: string, staticTokens: ReadonlySet<string>): string =>
  text.replace(TOKEN, token => (staticTokens.has(token) ? MASKED_STATIC : token));

function maskAll(input: ScanInput): MaskedTexts {
  const copyText = maskPlaceholders(input.copyText);
  const selection = maskDeclassified(maskPlaceholders(input.selection), input.declassified);
  return {
    copyText: { placeholders: copyText, static: maskStatic(copyText, input.staticTokens) },
    selection: { placeholders: selection, static: maskStatic(selection, input.staticTokens) },
  };
}

const alphanumericCount = (window: string): number => window.match(ALPHANUMERIC)?.length ?? 0;

function echoWindows(rawData: readonly Uint8Array[]) {
  const printable = new Set<string>();
  const hex = new Set<string>();
  rawData.forEach(bytes => {
    printableRuns(bytes, PRINTABLE_WINDOW).forEach(run => {
      for (let start = 0; start + PRINTABLE_WINDOW <= run.length; start++) {
        const window = run.slice(start, start + PRINTABLE_WINDOW);
        if (alphanumericCount(window) >= MIN_ALPHANUMERIC_IN_WINDOW) printable.add(window);
      }
    });
    const encoded = toHex(bytes);
    for (let start = 0; start + HEX_WINDOW <= encoded.length; start += 2) {
      hex.add(encoded.slice(start, start + HEX_WINDOW));
    }
  });
  return { printable, hex };
}

function windowIn(text: string, size: number, windows: ReadonlySet<string>): string | null {
  for (let start = 0; start + size <= text.length; start++) {
    const window = text.slice(start, start + size);
    if (windows.has(window)) return window;
  }
  return null;
}

function payloadEcho(selection: string, rawData: readonly Uint8Array[]): string | null {
  const windows = echoWindows(rawData);
  return (
    windowIn(selection, PRINTABLE_WINDOW, windows.printable) ??
    windowIn(selection.toLowerCase(), HEX_WINDOW, windows.hex)
  );
}

const excerptOf = (match: string): string => `${match.slice(0, EXCERPT_CHARS)}...(${match.length})`;

function collectHits(input: ScanInput): CanaryHit[] {
  const masked = maskAll(input);
  const hits: CanaryHit[] = [];
  const apiKey = input.apiKey ?? "";
  if (apiKey !== "" && input.copyText.includes(apiKey)) {
    hits.push({ rule: "R16", where: "copyText", excerpt: API_KEY_EXCERPT });
  }
  RULES.forEach(rule => {
    const match = rule.find(masked[rule.scope][rule.masking]);
    if (match !== null) hits.push({ rule: rule.id, where: rule.scope, excerpt: excerptOf(match) });
  });
  const echo = payloadEcho(masked.selection.static, input.rawData);
  if (echo !== null) hits.push({ rule: "R23", where: "selection", excerpt: excerptOf(echo) });
  return hits;
}

export function scanEgress(input: ScanInput): CanaryResult {
  try {
    const hits = collectHits(input);
    return hits.length === 0 ? { ok: true } : { ok: false, hits };
  } catch {
    return { ok: false, hits: [{ rule: "scanner-error", where: "copyText", excerpt: "" }] };
  }
}
