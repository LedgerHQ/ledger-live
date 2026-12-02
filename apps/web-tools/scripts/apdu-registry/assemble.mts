import type {
  ApduCommandEntry,
  ApduCommandTable,
  ApduRegistry,
  ApduRegistryDiagnostic,
  ApduRegistrySource,
  DmkLogFormat,
} from "../../src/pages/logsviewer-apdus/types.ts";
import type { KitExtraction } from "./extractKits.mts";
import type { LegacyExtraction } from "./extractLegacy.mts";
import { compareText } from "./ordering.mts";
import { pairKey } from "./pairs.mts";
import type { DeviceApps, LegacyOrigin, Pair, VirtualPackage } from "./types.mts";
import { OS_LEVEL_KIT } from "./workspace.mts";

export type Layer = ApduRegistrySource["layer"];

export type AssembleInput = {
  kits: KitExtraction;
  kitPackages: readonly VirtualPackage[];
  legacy: LegacyExtraction;
  legacyOrigins: readonly LegacyOrigin[];
  generic: Record<string, string>;
  logFormat: DmkLogFormat;
  diagnostics: readonly ApduRegistryDiagnostic[];
};

type Table = Map<string, Map<string, ApduCommandEntry>>;

type Unit = { origin: string; layer: Layer; apps: string[] };

type Contribution = {
  name: string;
  origin: string;
  pairs: Pair[];
  triggersDisconnection: boolean;
  statusMessages: Record<string, string>;
};

const COMMON_PREFIX = "b0";

export function kitLayer(name: string, apps: readonly string[]): Layer {
  if (OS_LEVEL_KIT.test(name)) return "os";
  return apps.length > 0 ? "app" : "cross-app";
}

export function legacyLayer(apps: DeviceApps | undefined): Layer {
  if (apps === "os") return "os";
  return apps === undefined ? "cross-app" : "app";
}

function legacyApps(apps: DeviceApps | undefined): string[] {
  return apps === undefined || apps === "os" ? [] : [...apps];
}

function entryOf(
  name: string,
  origin: string,
  pair: { p1?: number[]; p2?: number[] },
  triggersDisconnection: boolean,
  statusMessages: Record<string, string>,
): ApduCommandEntry {
  return {
    name,
    origin,
    ...(pair.p1 === undefined ? {} : { p1: pair.p1 }),
    ...(pair.p2 === undefined ? {} : { p2: pair.p2 }),
    ...(triggersDisconnection ? { triggersDisconnection: true as const } : {}),
    ...(Object.keys(statusMessages).length > 0 ? { statusMessages } : {}),
  };
}

function mergeSets(left?: number[], right?: number[]): number[] | undefined {
  if (left === undefined || right === undefined) return undefined;
  return [...new Set([...left, ...right])].sort((a, b) => a - b);
}

function mergeEntries(left: ApduCommandEntry, right: ApduCommandEntry): ApduCommandEntry {
  return entryOf(
    compareText(left.name, right.name) <= 0 ? left.name : right.name,
    left.origin,
    { p1: mergeSets(left.p1, right.p1), p2: mergeSets(left.p2, right.p2) },
    left.triggersDisconnection === true || right.triggersDisconnection === true,
    { ...left.statusMessages, ...right.statusMessages },
  );
}

function addEntry(table: Table, key: string, entry: ApduCommandEntry): void {
  const entries = table.get(key) ?? new Map<string, ApduCommandEntry>();
  const mergeKey = `${entry.name.toLowerCase()}\u0000${entry.origin}`;
  const existing = entries.get(mergeKey);
  entries.set(mergeKey, existing === undefined ? entry : mergeEntries(existing, entry));
  table.set(key, entries);
}

export function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  const isPrimitive = Object(value) !== value;
  if (isPrimitive) return value;
  const record = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(record)
      .sort(compareText)
      .map(key => [key, sortKeys(record[key])]),
  );
}

export function assembleRegistry(input: AssembleInput): ApduRegistry {
  const { kits, kitPackages, legacy, legacyOrigins, generic, logFormat, diagnostics } = input;
  const kitOrigins = new Set(kitPackages.map(pkg => pkg.name));
  const common: Table = new Map();
  const dashboard: Table = new Map();
  const crossApp: Table = new Map();
  const apps = new Map<string, Table>();
  const namesByUnit = new Map<string, Set<string>>();

  const place = (unit: Unit, contribution: Contribution) => {
    const names = namesByUnit.get(unit.origin) ?? new Set<string>();
    namesByUnit.set(unit.origin, names.add(contribution.name.toLowerCase()));
    for (const pair of contribution.pairs) {
      const key = pairKey(pair);
      const entry = entryOf(
        contribution.name,
        contribution.origin,
        pair,
        contribution.triggersDisconnection,
        contribution.statusMessages,
      );
      if (key.startsWith(COMMON_PREFIX)) addEntry(common, key, entry);
      else if (unit.layer === "os") addEntry(dashboard, key, entry);
      else if (unit.layer === "cross-app") addEntry(crossApp, key, entry);
      else {
        for (const app of unit.apps) {
          const table = apps.get(app) ?? new Map();
          addEntry(table, key, entry);
          apps.set(app, table);
        }
      }
    }
  };

  const sources: ApduRegistrySource[] = [];
  for (const pkg of kitPackages) {
    const kitApps = [...(kits.appNames.get(pkg.name) ?? [])];
    const unit: Unit = { origin: pkg.name, layer: kitLayer(pkg.name, kitApps), apps: kitApps };
    const commands = kits.commands.filter(command => command.origin === pkg.name);
    for (const command of commands) {
      if (command.pairs.length > 0) place(unit, command);
    }
    sources.push({
      origin: pkg.name,
      kind: "dmk-kit",
      version: pkg.version,
      layer: unit.layer,
      apps: kitApps,
      commands: namesByUnit.get(pkg.name)?.size ?? 0,
      unresolved: commands.filter(command => !command.stub && command.pairs.length === 0).length,
    });
  }

  const allLegacy = [...legacyOrigins, ...legacy.extraOrigins];
  const units = new Map(
    allLegacy.map(origin => [
      origin.origin,
      { origin: origin.origin, layer: legacyLayer(origin.apps), apps: legacyApps(origin.apps) },
    ]),
  );
  const toContribution = (send: LegacyExtraction["sends"][number]): Contribution => ({
    name: send.label,
    origin: send.origin,
    pairs: send.pairs,
    triggersDisconnection: send.triggersDisconnection,
    statusMessages: {},
  });
  for (const send of legacy.sends) place(units.get(send.origin) as Unit, toContribution(send));
  for (const { origin, from } of legacy.inherits) {
    const unit = units.get(origin) as Unit;
    for (const send of legacy.sends.filter(candidate => candidate.origin === from)) {
      place(unit, toContribution(send));
    }
  }
  for (const origin of allLegacy) {
    const count = legacy.siteCounts[origin.origin] ?? { sites: 0, resolved: 0 };
    sources.push({
      origin: origin.origin,
      kind: "legacy",
      ...(origin.version === undefined ? {} : { version: origin.version }),
      layer: legacyLayer(origin.apps),
      apps: legacyApps(origin.apps),
      commands: namesByUnit.get(origin.origin)?.size ?? 0,
      unresolved: count.sites - count.resolved,
    });
  }

  const rank = (entry: ApduCommandEntry) => (kitOrigins.has(entry.origin) ? 0 : 1);
  const toTable = (table: Table): ApduCommandTable =>
    Object.fromEntries(
      [...table.keys()]
        .sort(compareText)
        .map(key => [
          key,
          [...(table.get(key) as Map<string, ApduCommandEntry>).values()].sort(
            (a, b) =>
              rank(a) - rank(b) || compareText(a.name, b.name) || compareText(a.origin, b.origin),
          ),
        ]),
    );

  return {
    sources: sources.sort((a, b) => compareText(a.origin, b.origin)),
    logFormat: { ...logFormat },
    dashboardNames: [...kits.dashboardNames],
    logTagApps: { ...kits.logTagApps },
    common: toTable(common),
    dashboard: toTable(dashboard),
    apps: Object.fromEntries(
      [...apps.keys()].sort(compareText).map(app => [app, toTable(apps.get(app) as Table)]),
    ),
    crossApp: toTable(crossApp),
    statusMessages: {
      global: { ...kits.statusMessages.global },
      generic: { ...generic },
      byOrigin: { ...kits.statusMessages.byOrigin, ...legacy.statusMessages },
    },
    diagnostics: [...diagnostics].sort(
      (a, b) =>
        compareText(a.code, b.code) ||
        compareText(a.origin, b.origin) ||
        compareText(a.file, b.file) ||
        a.line - b.line ||
        compareText(a.reason, b.reason),
    ),
  };
}

export function renderRegistryModule(registry: ApduRegistry): string {
  const json = JSON.stringify(sortKeys(registry), null, 2);
  return `import type { ApduRegistry } from "./types";\n\nexport const APDU_REGISTRY: ApduRegistry = ${json};\n`;
}
