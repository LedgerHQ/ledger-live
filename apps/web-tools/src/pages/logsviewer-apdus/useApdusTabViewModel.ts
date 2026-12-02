import { useCallback, useMemo, useState } from "react";
import { VERDICT_TEXT } from "./constants";
import { decodeApduLogs } from "./decode";
import {
  formatGroupTitle,
  formatTime,
  pluralize,
  toApdusFile,
  toTextHref,
  toTranslatedText,
} from "./grouping";
import type {
  ApduRegistry,
  ApduRegistryDiagnostic,
  ApduRegistrySource,
  ApduSourceLog,
  DecodedExchange,
  DecodeDeps,
  ExchangeGroup,
  KitResult,
  LineRange,
  NameSource,
  Outcome,
  StatusMessage,
} from "./types";

export type InspectorTheme = "chromeLight" | "chromeDark";

export type ApdusTabProps = {
  logs: ReadonlyArray<ApduSourceLog>;
  rawText: string;
  rawHref: string;
  inspectorTheme: InspectorTheme;
  deviceModelId?: string | null;
  deviceVersion?: string | null;
  lineRanges?: ReadonlyArray<LineRange>;
};

export type ApduViewMode = "translated" | "raw";

export type ApduOutcomeTone = "success" | "error" | "warning";

export type ApduRowDetail = {
  id: string;
  request?: string;
  response?: string;
  statusWord?: string;
  originLabel: string;
  candidates: string[];
  logHint?: string;
  statusDetails: StatusMessage[];
  kitResult?: KitResult;
  chunkLabel?: string;
  location: string;
};

export type ApduRowModel = {
  id: string;
  time?: string;
  appLabel: string;
  tone: ApduOutcomeTone;
  title: string;
  sentence: string;
  outcome: Outcome;
  action: string;
  verdict: string;
  meta: string[];
  expanded: boolean;
  details: ApduRowDetail[];
};

export type ApdusTabViewModel = {
  mode: ApduViewMode;
  onModeChange: (value: string) => void;
  rows: ApduRowModel[];
  onToggleRow: (id: string) => void;
  summary: string;
  notices: string[];
  sourcesSummary: string;
  sources: string[];
  unresolved: string[];
  unresolvedSummary: string;
  translatedHref: string;
  apdusFileHref: string;
  rawText: string;
  rawHref: string;
  inspectorTheme: InspectorTheme;
  deviceSummary?: string;
  groups: ExchangeGroup[];
  registry: ApduRegistry;
  selectedGroupIds: ReadonlySet<string>;
  selectedGroups: ExchangeGroup[];
  onToggleSelected: (id: string) => void;
  canSelectAll: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
};

const NO_LINE_RANGES: ReadonlyArray<LineRange> = [];

function deviceSummaryOf(
  deviceModelId?: string | null,
  deviceVersion?: string | null,
): string | undefined {
  const parts = [deviceModelId, deviceVersion].filter(Boolean);
  return parts.length ? `Device: ${parts.join(" · ")}` : undefined;
}

const VIEW_MODES: ReadonlySet<string> = new Set<ApduViewMode>(["translated", "raw"]);

const ORIGIN_LABEL: Readonly<Record<NameSource, string>> = {
  log: "DMK log",
  registry: "Source code (installed kits / hw-app sources)",
  guess: "Best guess (app unknown)",
  generic: "Unknown",
};

const NO_REGISTRY_ENTRY_SUFFIX = " (no registry entry)";

const OUTCOME_TONE: Readonly<Record<Outcome, ApduOutcomeTone>> = {
  ok: "success",
  rejected: "error",
  error: "error",
  "app-missing": "error",
  unsupported: "error",
  locked: "warning",
  "no-response": "warning",
};

function isViewMode(value: string): value is ApduViewMode {
  return VIEW_MODES.has(value);
}

function toggled(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

function originLabelOf(exchange: DecodedExchange): string {
  const label = ORIGIN_LABEL[exchange.nameSource];
  const fromLogOnly = exchange.nameSource === "log" && exchange.entries.length === 0;
  return fromLogOnly ? `${label}${NO_REGISTRY_ENTRY_SUFFIX}` : label;
}

type LocationContext = { lineRanges: ReadonlyArray<LineRange>; deviceVersion?: string | null };

function entriesText(indices: readonly number[]): string {
  const list = indices.map(index => `#${index}`).join(", ");
  return `${indices.length === 1 ? "Entry" : "Entries"} ${list}`;
}

function entryRangeText(indices: readonly number[]): string {
  const first = Math.min(...indices);
  const last = Math.max(...indices);
  return first === last ? `Entry #${first}` : `Entries #${first}–#${last}`;
}

function linesText(indices: readonly number[], lineRanges: ReadonlyArray<LineRange>): string[] {
  const found = indices.flatMap(index => lineRanges[index] ?? []);
  if (!found.length) return [];
  const from = Math.min(...found.map(range => range.from));
  const to = Math.max(...found.map(range => range.to));
  return [from === to ? `Line ${from}` : `Lines ${from}–${to}`];
}

function appVersionText({ openApp, layer }: DecodedExchange): string[] {
  return layer === "app" && openApp.name !== undefined && openApp.version !== undefined
    ? [`App ${openApp.name} ${openApp.version}`]
    : [];
}

function osVersionText(exchange: DecodedExchange, deviceVersion?: string | null): string[] {
  const version = exchange.osVersion ?? deviceVersion;
  return version ? [`OS ${version}`] : [];
}

function toRowDetail(exchange: DecodedExchange, context: LocationContext): ApduRowDetail {
  const { raw, chunk } = exchange;
  const lines = linesText(raw.logIndices, context.lineRanges);
  return {
    id: raw.id,
    request: raw.request,
    response: raw.response,
    statusWord: exchange.response?.statusWord,
    originLabel: originLabelOf(exchange),
    candidates: exchange.candidates,
    logHint: exchange.logHint,
    statusDetails: exchange.statusDetails,
    kitResult: exchange.kitResult,
    chunkLabel: chunk ? `Chunk ${chunk.index}/${chunk.total}` : undefined,
    location: [entriesText(raw.logIndices), ...lines].join(" · "),
  };
}

function actionOf({ name, nameSource }: DecodedExchange): string {
  if (nameSource === "generic") return `Unknown command (${name})`;
  const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function toRow(
  group: ExchangeGroup,
  expandedIds: ReadonlySet<string>,
  context: LocationContext,
): ApduRowModel {
  const [first] = group.items;
  const indices = group.items.flatMap(item => item.raw.logIndices);
  return {
    id: group.id,
    time: first.raw.time === undefined ? undefined : formatTime(first.raw.time),
    appLabel: first.appLabel,
    tone: OUTCOME_TONE[group.outcome],
    title: formatGroupTitle(group),
    sentence: group.sentence,
    outcome: group.outcome,
    action: actionOf(first),
    verdict: VERDICT_TEXT[group.outcome],
    meta: [
      entryRangeText(indices),
      ...linesText(indices, context.lineRanges),
      ...appVersionText(first),
      ...osVersionText(first, context.deviceVersion),
    ],
    expanded: expandedIds.has(group.id),
    details: group.items.map(item => toRowDetail(item, context)),
  };
}

function formatSource(source: ApduRegistrySource): string {
  const version = source.version === undefined ? "" : ` ${source.version}`;
  return `${source.origin}${version} · ${pluralize(source.commands, "command")}`;
}

function formatDiagnostic(diagnostic: ApduRegistryDiagnostic): string {
  const location = diagnostic.file === "" ? "" : ` ${diagnostic.file}:${diagnostic.line}`;
  return `[${diagnostic.code}] ${diagnostic.origin}${location} — ${diagnostic.reason}`;
}

function sourcesSummaryOf(sources: readonly ApduRegistrySource[]): string {
  const kits = sources.filter(source => source.kind === "dmk-kit").length;
  const legacy = sources.length - kits;
  return `Names from ${pluralize(kits, "device kit")} and ${pluralize(legacy, "legacy source")}`;
}

export function useApdusTabViewModel(props: ApdusTabProps, deps: DecodeDeps): ApdusTabViewModel {
  const { logs, rawText, rawHref, inspectorTheme, deviceModelId, deviceVersion } = props;
  const { lineRanges = NO_LINE_RANGES } = props;
  const { registry } = deps;
  const [mode, setMode] = useState<ApduViewMode>("translated");
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [selectedGroupIds, setSelectedGroupIds] = useState<ReadonlySet<string>>(() => new Set());

  const decoded = useMemo(() => decodeApduLogs(logs, deps), [logs, deps]);

  const rows = useMemo(() => {
    const context = { lineRanges, deviceVersion };
    return decoded.groups.map(group => toRow(group, expandedIds, context));
  }, [decoded, expandedIds, lineRanges, deviceVersion]);

  const selectedGroups = useMemo(
    () => decoded.groups.filter(group => selectedGroupIds.has(group.id)),
    [decoded, selectedGroupIds],
  );

  const registryFooter = useMemo(
    () => ({
      sourcesSummary: sourcesSummaryOf(registry.sources),
      sources: registry.sources.map(formatSource),
      unresolved: registry.diagnostics.map(formatDiagnostic),
      unresolvedSummary: pluralize(registry.diagnostics.length, "generator warning"),
    }),
    [registry],
  );

  const hrefs = useMemo(
    () => ({
      translatedHref: toTextHref(toTranslatedText(decoded.groups)),
      apdusFileHref: toTextHref(toApdusFile(decoded.exchanges)),
    }),
    [decoded],
  );

  const onModeChange = useCallback((value: string) => {
    if (isViewMode(value)) setMode(value);
  }, []);

  const onToggleRow = useCallback((id: string) => {
    setExpandedIds(ids => toggled(ids, id));
  }, []);

  const onToggleSelected = useCallback((id: string) => {
    setSelectedGroupIds(ids => toggled(ids, id));
  }, []);

  const onSelectAll = useCallback(() => {
    setSelectedGroupIds(new Set(decoded.groups.map(group => group.id)));
  }, [decoded]);

  const onClearSelection = useCallback(() => {
    setSelectedGroupIds(new Set());
  }, []);

  return {
    mode,
    onModeChange,
    rows,
    onToggleRow,
    summary: `${pluralize(decoded.exchanges.length, "exchange")} · ${pluralize(decoded.groups.length, "group")}`,
    notices: decoded.notices,
    ...registryFooter,
    ...hrefs,
    rawText,
    rawHref,
    inspectorTheme,
    deviceSummary: deviceSummaryOf(deviceModelId, deviceVersion),
    groups: decoded.groups,
    registry,
    selectedGroupIds,
    selectedGroups,
    onToggleSelected,
    canSelectAll: selectedGroups.length < decoded.groups.length,
    onSelectAll,
    onClearSelection,
  };
}
