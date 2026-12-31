import { isRecord, toText, type LogEntry, type LogRecord } from "./logEntry";

export type InstalledApp = Readonly<{
  name: string;
  version: string;
  isUpToDate: boolean;
  availableVersion: string;
}>;

export type DeviceInfo = Readonly<{ model: string; version: string; knownModels: string[] }>;

export type LogsAnalysis = Readonly<{
  accountIds: readonly string[];
  userAgent: string;
  device: DeviceInfo | undefined;
  installedApps: readonly InstalledApp[];
  experimentalEnvs: readonly Readonly<{ key: string; value: string }>[];
  apdus: readonly string[];
  transactions: readonly LogEntry[];
  errors: readonly LogEntry[];
}>;

const EXPORT_META_MESSAGE = "exportLogsMeta";
const SYNCED_ACCOUNTS_PREFIX = "schedule js:2";
/** `live-dmk-logger` is the tag of older versions. */
const DMK_LOGGER_TAGS = ["live-dmk-logger", "DMK"];
const DMK_EXCHANGE_PREFIX = "[exchange]";

const asText = (value: unknown) => (typeof value === "string" ? value : "");
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const asRecord = (value: unknown): LogRecord => (isRecord(value) ? value : {});
const isText = (value: unknown): value is string => typeof value === "string";
const unique = (texts: readonly string[]) => [...new Set(texts)];

const isExportMeta = ({ message }: LogEntry) => message === EXPORT_META_MESSAGE;
const dataOf = ({ raw }: LogEntry) => asRecord(raw.data);
const resultOf = (entry: LogEntry) => asRecord(dataOf(entry).result);

/** The ids of the export metadata, if any, and those synced since: a sync may cover only some accounts. */
function getAccountIds(newestFirst: readonly LogEntry[]): string[] {
  const metaPosition = newestFirst.findIndex(isExportMeta);
  const meta = newestFirst[metaPosition];
  const newer = meta ? newestFirst.slice(0, metaPosition) : newestFirst;
  const synced = newer
    .filter(({ message }) => message.startsWith(SYNCED_ACCOUNTS_PREFIX))
    .flatMap(({ message }) => message.replace("schedule ", "").split(","))
    .map(id => id.trim())
    .filter(Boolean);
  return unique([...asList(meta?.raw.accountsIds).filter(isText), ...synced]);
}

/** Analytics logs carry the last seen device in `modelId`; their `deviceModelId` may be another one. */
function readDevice(entry: LogEntry): Omit<DeviceInfo, "knownModels"> | undefined {
  const data = dataOf(entry);
  if (data.modelId && data.deviceVersion) {
    return { model: asText(data.modelId), version: asText(data.deviceVersion) };
  }
  const listing = resultOf(entry);
  const model = asText(listing.deviceModelId);
  return model ? { model, version: asText(asRecord(listing.firmware).version) } : undefined;
}

/** The last device a log mentions, whether it connected or listed its apps. */
function getDevice(newestFirst: readonly LogEntry[]): DeviceInfo | undefined {
  for (const entry of newestFirst) {
    const device = readDevice(entry);
    if (!device) continue;
    const models = newestFirst.map(dataOf).find(({ modelIdList }) => modelIdList)?.modelIdList;
    return { ...device, knownModels: unique(asList(models).filter(isText)) };
  }
  return undefined;
}

function getInstalledApps(entries: readonly LogEntry[]): InstalledApp[] {
  const listing = entries.find(entry => Array.isArray(resultOf(entry).installed));
  if (!listing) return [];
  const apps = asList(resultOf(listing).installed)
    .filter(isRecord)
    .map(app => ({
      name: asText(app.name),
      version: asText(app.version),
      isUpToDate: Boolean(app.updated),
      availableVersion: asText(app.availableVersion),
    }));
  return [...new Map(apps.map(app => [app.name, app])).values()];
}

function getApdus(entries: readonly LogEntry[]): string[] {
  return entries
    .flatMap(({ type, message }) => {
      if (type === "apdu") return [message];
      const isDmkExchange =
        DMK_LOGGER_TAGS.some(tag => type.startsWith(tag)) &&
        message.startsWith(DMK_EXCHANGE_PREFIX);
      return isDmkExchange ? [message.slice(DMK_EXCHANGE_PREFIX.length).trimStart()] : [];
    })
    .filter((apdu, position, all) => apdu !== all[position - 1]);
}

/** Desktop exports the oldest log first, Mobile and the live logs start with the newest. */
function toNewestFirst(entries: readonly LogEntry[]): readonly LogEntry[] {
  return isOldestFirst(entries) ? [...entries].reverse() : entries;
}

/** Only Desktop numbers its logs, which settles the order of those sharing one date. */
function isOldestFirst(entries: readonly LogEntry[]): boolean {
  const times = entries.map(({ time }) => time).filter(Boolean);
  const firstTime = times[0] ?? "";
  const lastTime = times.at(-1) ?? "";
  if (firstTime !== lastTime) return firstTime < lastTime;
  return Number(entries[0]?.raw.logIndex) < Number(entries.at(-1)?.raw.logIndex);
}

/** Everything the tool shows beyond the raw logs. APDUs and transactions read in the order they happened. */
export function analyzeLogs(entries: readonly LogEntry[]): LogsAnalysis {
  const newestFirst = toNewestFirst(entries);
  const oldestFirst = [...newestFirst].reverse();
  const meta = newestFirst.find(isExportMeta)?.raw ?? {};
  return {
    accountIds: getAccountIds(newestFirst),
    userAgent: asText(meta.userAgent),
    device: getDevice(newestFirst),
    installedApps: getInstalledApps(newestFirst),
    experimentalEnvs: Object.entries(asRecord(meta.env))
      .filter(([key, value]) => key.includes("EXPERIMENTAL") && value)
      .map(([key, value]) => ({ key, value: toText(value) })),
    apdus: getApdus(oldestFirst),
    transactions: oldestFirst.filter(({ type }) => type === "transaction-summary"),
    errors: entries.filter(({ raw }) => raw.error),
  };
}
