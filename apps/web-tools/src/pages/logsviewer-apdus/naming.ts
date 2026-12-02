import { byteToHex } from "./apdu";
import {
  COMMON_CLA_PREFIX,
  CROSS_APP_LABEL,
  GENERIC_STATUS_SOURCE,
  GLOBAL_STATUS_SOURCE,
  KIT_RESULT_SOURCE,
  MAX_CANDIDATES,
  NO_RESPONSE_LABEL,
  OK_STATUS,
  OS_LABEL,
  OUTCOME_BY_STATUS,
  OUTCOME_TEXT,
  REJECTION_PATTERN,
  UNKNOWN_STATUS_LABEL,
} from "./constants";
import type {
  ApduCommandEntry,
  ApduCommandTable,
  ApduLayer,
  ApduRegistry,
  KitResult,
  NameSource,
  Outcome,
  ParsedApdu,
  StatusMessage,
} from "./types";

export type ResolveCommandInput = {
  apdu: ParsedApdu;
  layer: ApduLayer;
  tableApp?: string;
  libraryHost?: string;
  hints: readonly string[];
  adjacentHint?: string;
  registry: ApduRegistry;
};

export type ResolvedCommand = {
  name: string;
  source: NameSource;
  candidates: string[];
  entries: ApduCommandEntry[];
  appLabelApp?: string;
  tableApp?: string;
  logHint?: string;
  consumedHints: number;
};

export type DescribeStatusInput = {
  statusWord?: string;
  entries: readonly ApduCommandEntry[];
  tableApp?: string;
  kitResult?: KitResult;
  transportError?: string;
  registry: ApduRegistry;
};

export type StatusDescription = { outcome: Outcome; label: string; details: StatusMessage[] };

type CandidateScope = { label: string; appLabel?: string; app?: string };

type Candidate = CandidateScope & { entry: ApduCommandEntry };

const OS_SCOPE: CandidateScope = { label: OS_LABEL, appLabel: OS_LABEL };
const CROSS_APP_SCOPE: CandidateScope = { label: CROSS_APP_LABEL };

function appScope(app: string): CandidateScope {
  return { label: app, appLabel: app, app };
}

type StatusLabel = { label: string; source: string };

export function own<T>(
  record: Readonly<Record<string, T>> | undefined,
  key: string,
): T | undefined {
  return record !== undefined && Object.hasOwn(record, key) ? record[key] : undefined;
}

export function displayName(name: string): string {
  return `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
}

function sameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

function genericName(apdu: ParsedApdu): string {
  return `CLA ${byteToHex(apdu.cla)} INS ${byteToHex(apdu.ins)}`;
}

function tableCandidates(table: ApduCommandTable, key: string, scope: CandidateScope): Candidate[] {
  return (own(table, key) ?? []).map(entry => ({ ...scope, entry }));
}

function lookupCandidates(input: ResolveCommandInput): {
  candidates: Candidate[];
  pooled: boolean;
} {
  const { apdu, layer, tableApp, libraryHost, registry } = input;
  const { key } = apdu;
  if (key.startsWith(COMMON_CLA_PREFIX)) {
    return { candidates: tableCandidates(registry.common, key, OS_SCOPE), pooled: false };
  }
  if (layer === "os") {
    return { candidates: tableCandidates(registry.dashboard, key, OS_SCOPE), pooled: false };
  }
  if (layer === "app") {
    const appCandidates =
      tableApp === undefined
        ? []
        : tableCandidates(own(registry.apps, tableApp) ?? {}, key, appScope(tableApp));
    return {
      candidates: appCandidates.length
        ? appCandidates
        : tableCandidates(registry.crossApp, key, CROSS_APP_SCOPE),
      pooled: false,
    };
  }
  const appTables = Object.entries(registry.apps).filter(([app]) => app !== libraryHost);
  return {
    candidates: [
      ...tableCandidates(registry.dashboard, key, OS_SCOPE),
      ...appTables.flatMap(([app, table]) => tableCandidates(table, key, appScope(app))),
      ...tableCandidates(registry.crossApp, key, CROSS_APP_SCOPE),
    ],
    pooled: true,
  };
}

function matchesParam(values: readonly number[] | undefined, value: number): boolean {
  return values === undefined || values.includes(value);
}

function narrowAppCandidates(
  candidates: Candidate[],
  apdu: ParsedApdu,
  kitOrigins: ReadonlySet<string>,
): Candidate[] {
  const filtered = candidates.filter(
    ({ entry }) => matchesParam(entry.p1, apdu.p1) && matchesParam(entry.p2, apdu.p2),
  );
  const kept = filtered.length ? filtered : candidates;
  const fromKits = kept.filter(({ entry }) => kitOrigins.has(entry.origin));
  return fromKits.length ? fromKits : kept;
}

function narrowCandidates(
  candidates: Candidate[],
  apdu: ParsedApdu,
  kitOrigins: ReadonlySet<string>,
): Candidate[] {
  const labels = [...new Set(candidates.map(({ label }) => label))];
  return labels.flatMap(label =>
    narrowAppCandidates(
      candidates.filter(candidate => candidate.label === label),
      apdu,
      kitOrigins,
    ),
  );
}

function distinctNames(candidates: readonly Candidate[]): string[] {
  const byLowerName = new Map<string, string>();
  candidates.forEach(({ entry }) => {
    const lower = entry.name.toLowerCase();
    if (!byLowerName.has(lower)) byLowerName.set(lower, displayName(entry.name));
  });
  return [...byLowerName.values()].sort();
}

function candidateLabels(candidates: readonly Candidate[]): string[] {
  const labels = new Set(
    candidates.map(({ entry, label }) => `${label}: ${displayName(entry.name)}`),
  );
  return [...labels].slice(0, MAX_CANDIDATES);
}

function single<T>(values: readonly T[]): T | undefined {
  const distinct = new Set(values);
  return distinct.size === 1 ? [...distinct][0] : undefined;
}

function disagreeingHint(adjacentHint: string | undefined, name: string): string | undefined {
  return adjacentHint !== undefined && !sameName(adjacentHint, name) ? adjacentHint : undefined;
}

export function kitOriginsOf(registry: ApduRegistry): ReadonlySet<string> {
  return new Set(
    registry.sources.filter(source => source.kind === "dmk-kit").map(source => source.origin),
  );
}

export function resolveCommand(input: ResolveCommandInput): ResolvedCommand {
  const { apdu, layer, hints, adjacentHint, registry } = input;
  const { candidates: found, pooled } = lookupCandidates(input);
  const candidates = narrowCandidates(found, apdu, kitOriginsOf(registry));

  const hintIndex = hints.findIndex(hint =>
    candidates.some(({ entry }) => sameName(entry.name, hint)),
  );
  if (hintIndex >= 0) {
    const matched = candidates.filter(({ entry }) => sameName(entry.name, hints[hintIndex]));
    const name = displayName(matched[0].entry.name);
    return {
      name,
      source: "log",
      candidates: [],
      entries: matched.map(({ entry }) => entry),
      appLabelApp: pooled ? single(matched.map(({ appLabel }) => appLabel)) : undefined,
      tableApp: pooled ? single(matched.map(({ app }) => app)) : undefined,
      logHint: disagreeingHint(adjacentHint, name),
      consumedHints: hintIndex + 1,
    };
  }

  if (candidates.length && !pooled) {
    const name = distinctNames(candidates).join(" / ");
    return {
      name,
      source: "registry",
      candidates: [],
      entries: candidates.map(({ entry }) => entry),
      logHint: disagreeingHint(adjacentHint, name),
      consumedHints: 0,
    };
  }

  if (candidates.length) {
    const names = distinctNames(candidates);
    const guessed = names.length === 1;
    const name = guessed ? names[0] : genericName(apdu);
    return {
      name,
      source: guessed ? "guess" : "generic",
      candidates: candidateLabels(candidates),
      entries: guessed ? candidates.map(({ entry }) => entry) : [],
      appLabelApp: guessed ? single(candidates.map(({ appLabel }) => appLabel)) : undefined,
      tableApp: guessed ? single(candidates.map(({ app }) => app)) : undefined,
      logHint: disagreeingHint(adjacentHint, name),
      consumedHints: 0,
    };
  }

  if (layer === "app" && adjacentHint !== undefined) {
    return {
      name: displayName(adjacentHint),
      source: "log",
      candidates: [],
      entries: [],
      consumedHints: hints.lastIndexOf(adjacentHint) + 1,
    };
  }

  return {
    name: genericName(apdu),
    source: "generic",
    candidates: [],
    entries: [],
    logHint: adjacentHint,
    consumedHints: 0,
  };
}

function collectStatusLabels(input: DescribeStatusInput, statusWord: string): StatusLabel[] {
  const { entries, tableApp, kitResult, registry } = input;
  const { byOrigin, global, generic } = registry.statusMessages;
  const labels: Array<StatusLabel | undefined> = [];
  const kitError = kitResult?.status === "ERROR" ? kitResult : undefined;
  const kitErrorMatches = kitError?.errorCode === statusWord || statusWord === OK_STATUS;
  if (kitError?.message !== undefined && kitErrorMatches) {
    labels.push({ label: kitError.message, source: kitError.tag ?? KIT_RESULT_SOURCE });
  }
  entries.forEach(entry => {
    const label = own(entry.statusMessages, statusWord);
    labels.push(label === undefined ? undefined : { label, source: entry.origin });
  });
  entries.forEach(entry => {
    const label = own(own(byOrigin, entry.origin), statusWord);
    labels.push(label === undefined ? undefined : { label, source: entry.origin });
  });
  registry.sources
    .filter(source => tableApp !== undefined && source.apps.includes(tableApp))
    .forEach(source => {
      const label = own(own(byOrigin, source.origin), statusWord);
      labels.push(label === undefined ? undefined : { label, source: source.origin });
    });
  const globalLabel = own(global, statusWord);
  labels.push(
    globalLabel === undefined ? undefined : { label: globalLabel, source: GLOBAL_STATUS_SOURCE },
  );
  const genericLabel = own(generic, statusWord);
  labels.push(
    genericLabel === undefined ? undefined : { label: genericLabel, source: GENERIC_STATUS_SOURCE },
  );
  return labels.filter((label): label is StatusLabel => label !== undefined);
}

function mergeMessages(labels: readonly StatusLabel[]): StatusMessage[] {
  const sourcesByMessage = new Map<string, Set<string>>();
  labels.forEach(({ label, source }) => {
    sourcesByMessage.set(label, (sourcesByMessage.get(label) ?? new Set()).add(source));
  });
  return [...sourcesByMessage].map(([message, sources]) => ({ message, sources: [...sources] }));
}

function outcomeOf(
  statusWord: string,
  kitResult: KitResult | undefined,
  labels: readonly StatusLabel[],
): Outcome {
  if (statusWord === OK_STATUS) return kitResult?.status === "ERROR" ? "error" : "ok";
  const known = OUTCOME_BY_STATUS.get(statusWord);
  if (known !== undefined) return known;
  return labels.some(({ label }) => REJECTION_PATTERN.test(label)) ? "rejected" : "error";
}

export function describeStatus(input: DescribeStatusInput): StatusDescription {
  const { statusWord, kitResult, transportError } = input;
  if (statusWord === undefined) {
    return {
      outcome: "no-response",
      label: transportError ?? NO_RESPONSE_LABEL,
      details: transportError === undefined ? [] : [{ message: transportError, sources: [] }],
    };
  }
  const labels = collectStatusLabels(input, statusWord);
  const outcome = outcomeOf(statusWord, kitResult, labels);
  const details = mergeMessages(labels);
  const fallback = outcome === "ok" ? OUTCOME_TEXT.ok : UNKNOWN_STATUS_LABEL;
  return { outcome, label: labels[0]?.label ?? fallback, details };
}
