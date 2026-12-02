import type { ApduCommandTable, ApduRegistry } from "../../types";
import { GLOBAL_STATUS, NO_RESPONSE_LABEL, UNKNOWN_STATUS_LABEL } from "./statusLabels";
import { isPromptSafeLiteral } from "./validators";

export const DASHBOARD_APP = "Dashboard";

export const DEVICE_MODELS: ReadonlyMap<string, string> = new Map([
  ["nanoS", "nanoS"],
  ["nanoSP", "nanoSP"],
  ["nanoX", "nanoX"],
  ["blue", "blue"],
  ["stax", "stax"],
  ["europa", "flex"],
  ["flex", "flex"],
  ["apex", "apex"],
  ["apexp", "apex"],
]);

export const FIXED_TOKENS: ReadonlySet<string> = new Set([
  "device",
  "truncated",
  "omittedItems",
  "omittedExchanges",
  "items",
  "ref",
  "kind",
  "single",
  "chunks",
  "series",
  "polling",
  "exchange",
  "app",
  "command",
  "count",
  "head",
  "tail",
  "middle",
  "lc",
  "sw",
  "value",
  "firstTMs",
  "lastTMs",
  "statuses",
  "label",
  "sample",
  "session",
  "tMs",
  "layer",
  "os",
  "unknown",
  "nameSource",
  "log",
  "registry",
  "guess",
  "generic",
  "alternatives",
  "apdu",
  "cla",
  "ins",
  "p1",
  "p2",
  "coverage",
  "decoded",
  "opaque",
  "lengths",
  "only",
  "blocked",
  "malformed",
  "request",
  "response",
  "length",
  "fields",
  "status",
  "outcome",
  "success",
  "error",
  "pending",
  "chunk",
  "index",
  "total",
  "kitResult",
  "data",
  "errorCode",
  "SUCCESS",
  "ERROR",
  "payload",
  "appName",
  "appVersion",
  "appFlags",
  "statusType",
  "percentage",
  "voltage",
  "temperature",
  "current",
  "flags",
  "path",
  "chainId",
  "publicKey",
  "address",
  "chainCode",
  "version",
  "txData",
  "message",
  "messageLength",
  "signature",
  "display",
  "xpub",
  "fingerprint",
  "name",
  "isBootloader",
  "isOsu",
  "targetId",
  "seTargetId",
  "mcuTargetId",
  "seVersion",
  "mcuSephVersion",
  "mcuBootloaderVersion",
  "hwVersion",
  "langId",
  "secureElementFlags",
  "isPinValidated",
  "isOnboarded",
  "isInRecoveryMode",
  "hasValidCertificate",
  "isMcuCodeSigned",
  "charging",
  "none",
  "usb",
  "qi",
  "issueCharging",
  "issueTemperature",
  "issueBattery",
  "appsCount",
  "blindSigningEnabled",
  "web3ChecksEnabled",
  "web3ChecksOptIn",
  "present",
  "true",
  "false",
  "null",
  "REDACTED",
  "bytes",
  "chars",
  "BLOCKED",
  "Address",
  "PubKey",
  "ChainCode",
  "Xpub",
  "Fingerprint",
  "Signature",
  "TxData",
  "Message",
  "ChainId",
  "AppName",
  "Version",
  "Data",
  "Purpose",
  "Coin",
  "Acct",
  "Chg",
  "Idx",
  "Lvl6",
  "Lvl7",
  "Lvl8",
  "Lvl9",
  "Lvl10",
  "SecureChannel",
  "DeviceName",
  "LockScreen",
  "AppStorage",
  "Contacts",
  "BitcoinInterrupted",
  "BitcoinTx",
  "WalletPolicy",
  "ExchangeApp",
  "LedgerSync",
  DASHBOARD_APP,
]);

const TOKEN = /[A-Za-z0-9_]+/g;
const MASKABLE_TOKEN = /[G-Zg-z_]/;

export type Vocabulary = Readonly<{
  appKeys: ReadonlySet<string>;
  appNames: ReadonlySet<string>;
  commandNames: ReadonlySet<string>;
  staticTokens: ReadonlySet<string>;
}>;

export const toDeviceModel = (deviceModelId: unknown): string | null =>
  typeof deviceModelId === "string" ? (DEVICE_MODELS.get(deviceModelId) ?? null) : null;

const tableNames = (table: ApduCommandTable): string[] =>
  Object.values(table).flatMap(entries => entries.map(entry => entry.name));

const labelsOf = (table: Readonly<Record<string, string>> | undefined): string[] =>
  table ? Object.values(table) : [];

function registryLabels(registry: ApduRegistry): string[] {
  const tables = [
    registry.common,
    registry.dashboard,
    registry.crossApp,
    ...Object.values(registry.apps),
  ];
  return [
    ...tables.flatMap(table =>
      Object.values(table).flatMap(entries =>
        entries.flatMap(entry => labelsOf(entry.statusMessages)),
      ),
    ),
    ...Object.values(registry.statusMessages.byOrigin).flatMap(labelsOf),
    ...labelsOf(registry.statusMessages.global),
    ...labelsOf(registry.statusMessages.generic),
  ];
}

function tokensOf(texts: readonly string[]): string[] {
  return texts.flatMap(text => text.match(TOKEN) ?? []).filter(token => MASKABLE_TOKEN.test(token));
}

const safeSet = (values: readonly string[]): ReadonlySet<string> =>
  new Set(values.filter(isPromptSafeLiteral));

function buildVocabulary(registry: ApduRegistry): Vocabulary {
  const appKeys = safeSet(Object.keys(registry.apps));
  const appNames = new Set([...appKeys, ...safeSet(registry.dashboardNames)]);
  const commandNames = safeSet([
    ...tableNames(registry.common),
    ...tableNames(registry.dashboard),
    ...tableNames(registry.crossApp),
    ...Object.values(registry.apps).flatMap(tableNames),
  ]);
  const staticTokens = new Set([
    ...FIXED_TOKENS,
    ...tokensOf([
      ...appNames,
      ...commandNames,
      ...[...registryLabels(registry), ...GLOBAL_STATUS.values()].filter(isPromptSafeLiteral),
      UNKNOWN_STATUS_LABEL,
      NO_RESPONSE_LABEL,
    ]),
  ]);
  return { appKeys, appNames, commandNames, staticTokens };
}

const vocabularies = new WeakMap<ApduRegistry, Vocabulary>();

export function getVocabulary(registry: ApduRegistry): Vocabulary {
  const cached = vocabularies.get(registry);
  if (cached) return cached;
  const vocabulary = buildVocabulary(registry);
  vocabularies.set(registry, vocabulary);
  return vocabulary;
}
