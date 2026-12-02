import type {
  ApduCommandEntry,
  ApduCommandTable,
  ApduLayer,
  ApduRegistry,
  DecodedExchange,
  ExchangeGroup,
  NameSource,
} from "../../types";
import { CHUNK_HEAD, CHUNK_TAIL } from "../prompt/limits";
import { planItems } from "../prompt/selection";
import { byteToHex, parseHex } from "./hex";
import { projectKitResult } from "./kitResults";
import { lit, secretBytes, type DecodeContext } from "./payloadDecoders";
import { dispatchExchange, type Dispatch, type PayloadRule } from "./payloadRules";
import { formatBlocked } from "./placeholders";
import {
  NO_RESPONSE_LABEL,
  statusLabel,
  statusOutcome,
  type StatusContext,
  type StatusOutcome,
} from "./statusLabels";
import type {
  BlockCount,
  BlockReason,
  Coverage,
  Fields,
  PNode,
  Projection,
  ProjectionInput,
  Truncation,
} from "./types";
import { isBoundedInt } from "./validators";
import { DASHBOARD_APP, getVocabulary, toDeviceModel, type Vocabulary } from "./vocabulary";

const COMMON_CLA = 0xb0;
const HEADER_BYTES = 4;
const LC_INDEX = 4;
const STATUS_BYTES = 2;
const MAX_T_MS = 999_999_999;
const MAX_CHUNK = 9999;
const MAX_ALTERNATIVES = 5;
const NAME_SEPARATOR = " / ";
const CANDIDATE = /^([^:]{1,40}): (.{1,80})$/;
const CANDIDATE_APP_LABELS: ReadonlySet<string> = new Set(["OS", DASHBOARD_APP]);
const LAYERS: ReadonlySet<string> = new Set(["os", "app", "unknown"]);
const NAME_SOURCES: ReadonlySet<string> = new Set(["log", "registry", "guess", "generic"]);

type Header = Readonly<{ cla: number; ins: number; p1: number; p2: number; key: string }>;

type ParsedRequest =
  | Readonly<{ ok: true; header: Header; data: Uint8Array; lc: number | null }>
  | Readonly<{ ok: false; header: Header | null }>;

type ParsedResponse =
  | Readonly<{ kind: "none" }>
  | Readonly<{ kind: "malformed" }>
  | Readonly<{ kind: "ok"; data: Uint8Array; sw: string }>;

type ValidRequest = Extract<ParsedRequest, { ok: true }>;

type ValidResponse = Exclude<ParsedResponse, { kind: "malformed" }>;

type Routing = Readonly<{
  layer: ApduLayer;
  app: string | null;
  deviceApps: readonly string[];
  trackedApp: string | null;
  trackedOs: boolean;
}>;

type Routed = Readonly<{
  routing: Routing;
  request: ParsedRequest;
  response: ParsedResponse;
  valid: Readonly<{ request: ValidRequest; response: ValidResponse; dispatch: Dispatch }> | null;
}>;

type RoutedExchange = Readonly<{ exchange: DecodedExchange; routed: Routed }>;

type OpenAppView = Readonly<{ deviceApps: readonly string[]; observedApp: string | null }>;

type StatusView = Readonly<{ sw: string | null; label: string; outcome: StatusOutcome }>;

type ResponseView = Readonly<{ length: number | null; fields: Fields }>;

type ExchangeAnalysis = Readonly<{
  session: string | null;
  tMs: number | null;
  app: string | null;
  layer: ApduLayer;
  command: string | null;
  nameSource: NameSource;
  alternatives: readonly string[];
  header: Header | null;
  lc: number | null;
  coverage: Coverage;
  request: Fields;
  response: ResponseView | null;
  status: StatusView | null;
  chunk: Readonly<{ index: number; total: number }> | null;
  kitResult: PNode;
  blocked: BlockReason | null;
  trackedApp: string | null;
}>;

type ProjectContext = Readonly<{
  registry: ApduRegistry;
  vocab: Vocabulary;
  sessions: Map<string, string>;
  origin: number | null;
}>;

type Payload = Readonly<{
  coverage: Coverage;
  lc: number | null;
  request: Fields;
  response: ResponseView | null;
  kitResult: PNode;
  blocked: BlockReason | null;
}>;

const obj = (entries: Fields): PNode => ({ t: "obj", entries });
const arr = (items: readonly PNode[]): PNode => ({ t: "arr", items });
const NULL_NODE = lit(null);

const ownValue = <T>(record: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;

function parseRequest(hex: unknown): ParsedRequest {
  const bytes = typeof hex === "string" ? parseHex(hex) : null;
  if (!bytes || bytes.length < HEADER_BYTES) return { ok: false, header: null };
  const header = {
    cla: bytes[0],
    ins: bytes[1],
    p1: bytes[2],
    p2: bytes[3],
    key: `${byteToHex(bytes[0])}${byteToHex(bytes[1])}`.toLowerCase(),
  };
  if (bytes.length === HEADER_BYTES) return { ok: true, header, data: new Uint8Array(0), lc: null };
  const data = bytes.subarray(LC_INDEX + 1);
  const lc = bytes[LC_INDEX];
  return lc === data.length ? { ok: true, header, data, lc } : { ok: false, header };
}

function parseResponse(hex: unknown): ParsedResponse {
  if (hex === undefined) return { kind: "none" };
  const bytes = typeof hex === "string" ? parseHex(hex) : null;
  if (!bytes || bytes.length < STATUS_BYTES) return { kind: "malformed" };
  const split = bytes.length - STATUS_BYTES;
  return {
    kind: "ok",
    data: bytes.subarray(0, split),
    sw: `${byteToHex(bytes[split])}${byteToHex(bytes[split + 1])}`,
  };
}

const lowerFirst = (name: string): string => `${name.charAt(0).toLowerCase()}${name.slice(1)}`;

function scopedEntries(
  header: Header,
  trackedApp: string | null,
  trackedOs: boolean,
  registry: ApduRegistry,
): readonly ApduCommandEntry[] | null {
  const entriesIn = (table: ApduCommandTable): readonly ApduCommandEntry[] =>
    ownValue(table, header.key) ?? [];
  if (header.cla === COMMON_CLA) return entriesIn(registry.common);
  if (trackedOs) return entriesIn(registry.dashboard);
  if (trackedApp === null) return null;
  return [...entriesIn(registry.apps[trackedApp]), ...entriesIn(registry.crossApp)];
}

function validateCommand(
  name: unknown,
  source: NameSource,
  entries: readonly ApduCommandEntry[] | null,
  vocab: Vocabulary,
): string | null {
  if (typeof name !== "string" || entries === null || source === "generic") return null;
  if (source === "log") return vocab.commandNames.has(name) ? name : null;
  const canonical = name
    .split(NAME_SEPARATOR)
    .map(part => entries.find(entry => lowerFirst(entry.name) === lowerFirst(part))?.name);
  const allKnown = canonical.every(part => part !== undefined && vocab.commandNames.has(part));
  return allKnown ? canonical.join(NAME_SEPARATOR) : null;
}

function isKnownCandidate(candidate: string, vocab: Vocabulary): boolean {
  if (vocab.commandNames.has(candidate)) return true;
  const match = CANDIDATE.exec(candidate);
  if (!match) return false;
  const appKnown = vocab.appKeys.has(match[1]) || CANDIDATE_APP_LABELS.has(match[1]);
  return appKnown && vocab.commandNames.has(match[2]);
}

function alternativesOf(candidates: unknown, vocab: Vocabulary): string[] {
  if (!Array.isArray(candidates)) return [];
  const known = candidates.filter(
    (candidate): candidate is string =>
      typeof candidate === "string" && isKnownCandidate(candidate, vocab),
  );
  return [...new Set(known)].slice(0, MAX_ALTERNATIVES);
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

function chunkOf(chunk: DecodedExchange["chunk"]): ExchangeAnalysis["chunk"] {
  if (!chunk) return null;
  const { index, total } = chunk;
  const valid =
    isBoundedInt(index, 1, MAX_CHUNK) && isBoundedInt(total, 1, MAX_CHUNK) && index <= total;
  return valid ? { index, total } : null;
}

function sessionRef(sessionId: unknown, sessions: Map<string, string>): string | null {
  if (typeof sessionId !== "string" || sessionId.length === 0) return null;
  const known = sessions.get(sessionId);
  if (known) return known;
  const ref = `S${sessions.size + 1}`;
  sessions.set(sessionId, ref);
  return ref;
}

function relativeTime(time: unknown, origin: number | null): number | null {
  if (!isFiniteNumber(time) || origin === null) return null;
  return Math.min(MAX_T_MS, Math.max(0, Math.round(time - origin)));
}

function statusView(response: ParsedResponse, context: StatusContext): StatusView | null {
  if (response.kind === "none") return { sw: null, label: NO_RESPONSE_LABEL, outcome: "pending" };
  if (response.kind === "malformed") return null;
  return {
    sw: response.sw,
    label: statusLabel(response.sw, context),
    outcome: statusOutcome(response.sw),
  };
}

const opaqueFields = (rule: PayloadRule | null, data: Uint8Array): Fields =>
  data.length === 0 ? [] : [["data", secretBytes(rule ? rule.opaqueClass : "Data", data)]];

function decodeSide(
  decoder: PayloadRule["request"] | undefined,
  rule: PayloadRule | null,
  context: DecodeContext,
): Readonly<{ fields: Fields; decoded: boolean }> {
  const fields = decoder ? decoder(context) : null;
  return fields
    ? { fields, decoded: true }
    : { fields: opaqueFields(rule, context.data), decoded: false };
}

function rulePayload(
  rule: PayloadRule | null,
  request: ValidRequest,
  response: ValidResponse,
  kitResult: unknown,
  vocab: Vocabulary,
): Payload {
  const base = { p1: request.header.p1, p2: request.header.p2, vocab };
  const requestSide = decodeSide(rule?.request, rule, { ...base, data: request.data });
  const responseSide =
    response.kind === "ok" && response.data.length > 0
      ? decodeSide(rule?.response, rule, { ...base, data: response.data })
      : { fields: [], decoded: true };
  const decoded = rule !== null && requestSide.decoded && responseSide.decoded;
  return {
    coverage: decoded ? "decoded" : "opaque",
    lc: request.lc,
    request: requestSide.fields,
    response:
      response.kind === "ok" ? { length: response.data.length, fields: responseSide.fields } : null,
    kitResult: projectKitResult(rule?.kit, kitResult, vocab),
    blocked: null,
  };
}

const lengthlessResponse = (response: ParsedResponse): ResponseView | null =>
  response.kind === "ok" ? { length: null, fields: [] } : null;

function payloadOf(routed: Routed, kitResult: unknown, vocab: Vocabulary): Payload {
  const { valid } = routed;
  if (valid === null) {
    return {
      coverage: "malformed",
      lc: null,
      request: [],
      response: lengthlessResponse(routed.response),
      kitResult: NULL_NODE,
      blocked: null,
    };
  }
  const { request, response, dispatch } = valid;
  if (dispatch.kind === "blocked") {
    return {
      coverage: "blocked",
      lc: null,
      request: [["payload", lit(formatBlocked(dispatch.reason))]],
      response: lengthlessResponse(response),
      kitResult: NULL_NODE,
      blocked: dispatch.reason,
    };
  }
  if (dispatch.kind === "lengths-only") {
    return {
      coverage: "lengths-only",
      lc: request.lc,
      request: [],
      response: response.kind === "ok" ? { length: response.data.length, fields: [] } : null,
      kitResult: NULL_NODE,
      blocked: null,
    };
  }
  return rulePayload(dispatch.rule, request, response, kitResult, vocab);
}

function openAppView(openApp: unknown): OpenAppView {
  const state = (typeof openApp === "object" && openApp !== null ? openApp : {}) as Partial<
    Record<"name" | "library" | "certainty", unknown>
  >;
  const { name, library, certainty } = state;
  const deviceApps = [name, library].filter((value): value is string => typeof value === "string");
  const observedApp =
    certainty === "observed" && library === undefined && typeof name === "string" ? name : null;
  return { deviceApps, observedApp };
}

function routeExchange(exchange: DecodedExchange, vocab: Vocabulary): Routed {
  const raw = exchange.raw;
  const layer: ApduLayer = LAYERS.has(exchange.layer) ? exchange.layer : "unknown";
  const tracked = exchange.appEvidence === "tracked";
  const app = typeof exchange.tableApp === "string" ? exchange.tableApp : null;
  const { deviceApps, observedApp } = openAppView(exchange.openApp);
  const contradicted =
    observedApp !== null && vocab.appKeys.has(observedApp) && observedApp !== app;
  const trackedApp =
    tracked && layer === "app" && app !== null && vocab.appKeys.has(app) && !contradicted
      ? app
      : null;
  const trackedOs = tracked && layer === "os";
  const routing: Routing = { layer, app, deviceApps, trackedApp, trackedOs };
  const request = parseRequest(raw.request);
  const response = parseResponse(raw.response);
  const valid =
    request.ok && response.kind !== "malformed"
      ? {
          request,
          response,
          dispatch: dispatchExchange({
            cla: request.header.cla,
            key: request.header.key,
            app,
            deviceApps,
            trackedApp,
            trackedOs,
          }),
        }
      : null;
  return { routing, request, response, valid };
}

const isWithheld = ({ routed }: RoutedExchange): boolean =>
  routed.valid?.dispatch.kind === "blocked";

function analyseExchange(
  { exchange, routed }: RoutedExchange,
  context: ProjectContext,
): ExchangeAnalysis {
  const { registry, vocab } = context;
  const { routing, request, response } = routed;
  const { layer, trackedApp, trackedOs } = routing;
  const header = request.header;
  const entries = header ? scopedEntries(header, trackedApp, trackedOs, registry) : null;
  const declaredSource = exchange.nameSource;
  const source: NameSource = NAME_SOURCES.has(declaredSource) ? declaredSource : "generic";
  const command = validateCommand(exchange.name, source, entries, vocab);
  const payload = payloadOf(routed, exchange.kitResult, vocab);
  return {
    session: sessionRef(exchange.raw.sessionId, context.sessions),
    tMs: relativeTime(exchange.raw.time, context.origin),
    app: trackedApp ?? (trackedOs ? DASHBOARD_APP : null),
    layer,
    command,
    nameSource: command === null ? "generic" : source,
    alternatives: alternativesOf(exchange.candidates, vocab),
    header,
    status: statusView(response, { registry, app: trackedApp, key: header?.key ?? null }),
    chunk: payload.blocked === null ? chunkOf(exchange.chunk) : null,
    trackedApp,
    ...payload,
  };
}

function apduNode(header: Header | null, withheld: boolean): PNode {
  if (!header) return NULL_NODE;
  return obj([
    ["cla", lit(byteToHex(header.cla))],
    ["ins", lit(byteToHex(header.ins))],
    ["p1", lit(withheld ? null : byteToHex(header.p1))],
    ["p2", lit(withheld ? null : byteToHex(header.p2))],
  ]);
}

function exchangeNode(analysis: ExchangeAnalysis, ref: number): PNode {
  const { header, response, status, chunk } = analysis;
  return obj([
    ["ref", lit(`E${ref}`)],
    ["session", lit(analysis.session)],
    ["tMs", lit(analysis.tMs)],
    ["app", lit(analysis.app)],
    ["layer", lit(analysis.layer)],
    ["command", lit(analysis.command)],
    ["nameSource", lit(analysis.nameSource)],
    ["alternatives", arr(analysis.alternatives.map(lit))],
    ["apdu", apduNode(header, analysis.blocked !== null)],
    ["lc", lit(analysis.lc)],
    ["coverage", lit(analysis.coverage)],
    ["request", obj(analysis.request)],
    [
      "response",
      response
        ? obj([
            ["length", lit(response.length)],
            ["fields", obj(response.fields)],
          ])
        : NULL_NODE,
    ],
    [
      "status",
      status
        ? obj([
            ["sw", lit(status.sw)],
            ["label", lit(status.label)],
            ["outcome", lit(status.outcome)],
          ])
        : NULL_NODE,
    ],
    [
      "chunk",
      chunk
        ? obj([
            ["index", lit(chunk.index)],
            ["total", lit(chunk.total)],
          ])
        : NULL_NODE,
    ],
    ["kitResult", analysis.kitResult],
  ]);
}

function countBy<T extends string | number>(values: readonly T[]): [T, number][] {
  const counts = new Map<T, number>();
  values.forEach(value => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts.entries()].sort(([left], [right]) => (left < right ? -1 : 1));
}

const nonNull = <T>(value: T | null): value is T => value !== null;

function runNode(
  kind: "chunks" | "series",
  analyses: readonly ExchangeAnalysis[],
  groupRef: number,
  firstRef: number,
): PNode {
  const tailStart = Math.max(CHUNK_HEAD, analyses.length - CHUNK_TAIL);
  const middle = analyses.slice(CHUNK_HEAD, tailStart);
  const refNodes = (from: number, to: number) =>
    analyses
      .slice(from, to)
      .map((analysis, offset) => exchangeNode(analysis, firstRef + from + offset));
  return obj([
    ["ref", lit(`G${groupRef}`)],
    ["kind", lit(kind)],
    ["app", lit(analyses[0].app)],
    ["command", lit(analyses[0].command)],
    ["count", lit(analyses.length)],
    ["head", arr(refNodes(0, Math.min(CHUNK_HEAD, analyses.length)))],
    ["tail", arr(refNodes(tailStart, analyses.length))],
    [
      "middle",
      obj([
        ["count", lit(middle.length)],
        [
          "lc",
          arr(
            countBy(middle.map(analysis => analysis.lc).filter(nonNull)).map(([value, count]) =>
              obj([
                ["value", lit(value)],
                ["count", lit(count)],
              ]),
            ),
          ),
        ],
        [
          "sw",
          arr(
            countBy(middle.map(analysis => analysis.status?.sw ?? null).filter(nonNull)).map(
              ([sw, count]) =>
                obj([
                  ["sw", lit(sw)],
                  ["count", lit(count)],
                ]),
            ),
          ),
        ],
      ]),
    ],
  ]);
}

function pollingNode(
  analyses: readonly ExchangeAnalysis[],
  groupRef: number,
  firstRef: number,
): PNode {
  const first = analyses[0];
  const last = analyses[analyses.length - 1];
  const tally = new Map<string, { sw: string | null; label: string | null; count: number }>();
  analyses.forEach(analysis => {
    const sw = analysis.status?.sw ?? null;
    const label = analysis.status?.label ?? null;
    const key = `${sw ?? ""}|${label ?? ""}`;
    const known = tally.get(key);
    if (known) known.count += 1;
    else tally.set(key, { sw, label, count: 1 });
  });
  const statuses = [...tally.keys()].sort().map(key => {
    const { sw, label, count } = tally.get(key) as {
      sw: string | null;
      label: string | null;
      count: number;
    };
    return obj([
      ["sw", lit(sw)],
      ["label", lit(label)],
      ["count", lit(count)],
    ]);
  });
  return obj([
    ["ref", lit(`G${groupRef}`)],
    ["kind", lit("polling")],
    ["app", lit(first.app)],
    ["command", lit(first.command)],
    ["count", lit(analyses.length)],
    ["firstTMs", lit(first.tMs)],
    ["lastTMs", lit(last.tMs)],
    ["statuses", arr(statuses)],
    ["sample", exchangeNode(first, firstRef)],
  ]);
}

function withheldNode(
  analyses: readonly ExchangeAnalysis[],
  groupRef: number,
  firstRef: number,
): PNode {
  return obj([
    ["ref", lit(`G${groupRef}`)],
    ["kind", lit("blocked")],
    ["exchange", exchangeNode(analyses[analyses.length - 1], firstRef)],
  ]);
}

function groupNode(
  group: ExchangeGroup,
  analyses: readonly ExchangeAnalysis[],
  groupRef: number,
  firstRef: number,
): PNode {
  if (group.kind === "repeat") return pollingNode(analyses, groupRef, firstRef);
  if (group.kind === "series") return runNode("series", analyses, groupRef, firstRef);
  if (group.kind === "chunks" || analyses.length > 1)
    return runNode("chunks", analyses, groupRef, firstRef);
  return obj([
    ["ref", lit(`G${groupRef}`)],
    ["kind", lit("single")],
    ["exchange", exchangeNode(analyses[0], firstRef)],
  ]);
}

const itemsOf = (group: ExchangeGroup): readonly DecodedExchange[] =>
  Array.isArray(group.items) ? group.items : [];

function rawBytesOf(exchanges: readonly DecodedExchange[]): Uint8Array[] {
  return exchanges.flatMap(exchange =>
    [exchange.raw.request, exchange.raw.response].flatMap(hex => {
      const bytes = typeof hex === "string" ? parseHex(hex) : null;
      return bytes && bytes.length > 0 ? [bytes] : [];
    }),
  );
}

function earliestTime(exchanges: readonly DecodedExchange[]): number | null {
  const times = exchanges.map(exchange => exchange.raw.time).filter(isFiniteNumber);
  return times.length === 0 ? null : Math.min(...times);
}

function collectDeclassified(node: PNode, into: Set<string>): void {
  if (node.t === "lit" && node.declassified && typeof node.v === "string") into.add(node.v);
  if (node.t === "obj") node.entries.forEach(([, child]) => collectDeclassified(child, into));
  if (node.t === "arr") node.items.forEach(child => collectDeclassified(child, into));
}

function blockCounts(analyses: readonly ExchangeAnalysis[]): BlockCount[] {
  return countBy(analyses.map(analysis => analysis.blocked).filter(nonNull)).map(
    ([reason, count]) => ({
      reason,
      count,
    }),
  );
}

const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

export function projectSelection(input: ProjectionInput): Projection {
  const vocab = getVocabulary(input.registry);
  const groups = input.groups.filter(group => itemsOf(group).length > 0);
  const allExchanges = groups.flatMap(itemsOf);
  const context: ProjectContext = {
    registry: input.registry,
    vocab,
    sessions: new Map(),
    origin: earliestTime(allExchanges),
  };
  const routedGroups: RoutedExchange[][] = groups.map(group =>
    itemsOf(group).map(exchange => ({ exchange, routed: routeExchange(exchange, vocab) })),
  );
  const withheld = routedGroups.map(members => members.every(isWithheld));
  const shownCounts = routedGroups.map((members, index) => (withheld[index] ? 1 : members.length));
  const firstRefs: number[] = [];
  shownCounts.reduce((nextRef, count) => {
    firstRefs.push(nextRef);
    return nextRef + count;
  }, 1);
  const plan = planItems(groups.length);
  const keptAnalyses: ExchangeAnalysis[] = [];
  const items = plan.kept.map(index => {
    const analyses = routedGroups[index].map(member => analyseExchange(member, context));
    keptAnalyses.push(...analyses);
    return withheld[index]
      ? withheldNode(analyses, index + 1, firstRefs[index])
      : groupNode(groups[index], analyses, index + 1, firstRefs[index]);
  });
  const truncation: Truncation | null =
    plan.omitted.length === 0
      ? null
      : {
          omittedItems: plan.omitted.length,
          omittedExchanges: sum(plan.omitted.map(index => shownCounts[index])),
          after: plan.omitted[0],
          before: plan.omitted[plan.omitted.length - 1] + 2,
        };
  const root = obj([
    ["device", lit(toDeviceModel(input.deviceModelId))],
    [
      "truncated",
      truncation
        ? obj([
            ["omittedItems", lit(truncation.omittedItems)],
            ["omittedExchanges", lit(truncation.omittedExchanges)],
          ])
        : NULL_NODE,
    ],
    ["items", arr(items)],
  ]);
  const declassified = new Set<string>();
  collectDeclassified(root, declassified);
  return {
    root,
    apps: [...new Set(keptAnalyses.map(analysis => analysis.trackedApp).filter(nonNull))].sort(),
    rawData: rawBytesOf(allExchanges),
    declassified: [...declassified],
    stats: {
      exchanges: sum(shownCounts),
      items: groups.length,
      lengthsOnly: keptAnalyses.filter(analysis => analysis.coverage === "lengths-only").length,
      blocked: blockCounts(keptAnalyses),
      truncation,
    },
  };
}
