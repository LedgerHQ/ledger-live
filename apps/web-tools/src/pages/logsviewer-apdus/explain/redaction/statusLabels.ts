import type {
  ApduCommandEntry,
  ApduCommandTable,
  ApduRegistry,
  ApduRegistrySource,
} from "../../types";
import { isPromptSafeLiteral } from "./validators";

export const UNKNOWN_STATUS_LABEL = "unknown status word";
export const NO_RESPONSE_LABEL = "no response";
const SUCCESS_STATUS = "9000";

export const GLOBAL_STATUS: ReadonlyMap<string, string> = new Map([
  ["9000", "Success"],
  ["5515", "Device is locked"],
  ["5501", "Action refused on device"],
  ["5502", "PIN is not set"],
  ["5223", "Device internal error"],
  ["6e00", "CLA not supported"],
  ["6d00", "INS not supported"],
  ["6985", "Condition of use not satisfied (denied by the user?)"],
  ["6982", "Security not satisfied (dongle locked or have invalid access rights)"],
  ["6a80", "Invalid data received"],
  ["6b00", "Invalid parameter received"],
  ["6700", "Incorrect length"],
]);

type StatusTable = Readonly<Record<string, string>>;

const GLOBAL_STATUS_TABLE: StatusTable = Object.fromEntries(GLOBAL_STATUS);

export type StatusOutcome = "success" | "error" | "pending";

export type StatusContext = Readonly<{
  registry: ApduRegistry;
  app: string | null;
  key: string | null;
}>;

const ownValue = <T>(record: Readonly<Record<string, T>>, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;

const entriesAt = (table: ApduCommandTable, key: string | null): readonly ApduCommandEntry[] =>
  key === null ? [] : (ownValue(table, key) ?? []);

const entryTables = (entries: readonly ApduCommandEntry[]): StatusTable[] =>
  entries.flatMap(entry => (entry.statusMessages ? [entry.statusMessages] : []));

function originTables(
  registry: ApduRegistry,
  serves: (source: ApduRegistrySource) => boolean,
): StatusTable[] {
  const origins = registry.sources
    .filter(serves)
    .map(source => source.origin)
    .sort();
  return origins.flatMap(origin => {
    const table = ownValue(registry.statusMessages.byOrigin, origin);
    return table ? [table] : [];
  });
}

const servesOs = (source: ApduRegistrySource): boolean => source.layer === "os";

function contextTables({ registry, app, key }: StatusContext): StatusTable[] {
  const appTables =
    app === null
      ? []
      : [
          ...entryTables(entriesAt(ownValue(registry.apps, app) ?? {}, key)),
          ...originTables(registry, source => source.apps.includes(app)),
        ];
  return [
    ...appTables,
    ...entryTables(entriesAt(registry.common, key)),
    ...entryTables(entriesAt(registry.dashboard, key)),
    ...originTables(registry, servesOs),
    registry.statusMessages.global,
    GLOBAL_STATUS_TABLE,
    registry.statusMessages.generic,
  ];
}

function firstLabel(tables: readonly StatusTable[], sw: string): string {
  for (const table of tables) {
    const label = ownValue(table, sw) ?? ownValue(table, sw.toUpperCase());
    if (label !== undefined) return isPromptSafeLiteral(label) ? label : UNKNOWN_STATUS_LABEL;
  }
  return UNKNOWN_STATUS_LABEL;
}

export const statusLabel = (sw: string, context: StatusContext): string =>
  firstLabel(contextTables(context), sw.toLowerCase());

export const statusOutcome = (sw: string | null): StatusOutcome =>
  sw === null ? "pending" : sw.toLowerCase() === SUCCESS_STATUS ? "success" : "error";

const SW_KEY = /^[0-9a-fA-F]{4}$/;

function osReferenceTables(registry: ApduRegistry): StatusTable[] {
  const osEntries = [registry.common, registry.dashboard].flatMap(table =>
    Object.keys(table)
      .sort()
      .flatMap(key => entryTables(entriesAt(table, key))),
  );
  return [
    ...osEntries,
    ...originTables(registry, servesOs),
    registry.statusMessages.global,
    GLOBAL_STATUS_TABLE,
  ];
}

export function statusReferenceLines(tables: readonly StatusTable[]): string[] {
  const codes = new Set(
    tables
      .flatMap(table => Object.keys(table).filter(code => SW_KEY.test(code)))
      .map(code => code.toLowerCase()),
  );
  return [...codes].sort().map(code => `${code.toUpperCase()} ${firstLabel(tables, code)}`);
}

export const osStatusReferenceLines = (registry: ApduRegistry): string[] =>
  statusReferenceLines(osReferenceTables(registry));

export function appStatusTables(registry: ApduRegistry, app: string): StatusTable[] {
  const table = ownValue(registry.apps, app) ?? {};
  const appEntries = Object.keys(table)
    .sort()
    .flatMap(key => entryTables(entriesAt(table, key)));
  return [...appEntries, ...originTables(registry, source => source.apps.includes(app))];
}
