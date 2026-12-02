import type { KitSchemaId } from "./kitResults";
import {
  appAndVersionResponse,
  batteryRequest,
  batteryResponse,
  btcExtendedPubkeyRequest,
  btcExtendedPubkeyResponse,
  ethAppConfigurationResponse,
  ethGetAddressRequest,
  ethGetAddressResponse,
  ethPersonalMessageRequest,
  ethSignTransactionRequest,
  fingerprintResponse,
  lengthOnly,
  noData,
  openAppRequest,
  signatureResponse,
  solanaPubKeyRequest,
  solanaPubKeyResponse,
  type SideDecoder,
} from "./payloadDecoders";
import type { BlockReason, PlaceholderClass } from "./types";

export type PayloadRule = Readonly<{
  request: SideDecoder;
  response: SideDecoder;
  opaqueClass: PlaceholderClass;
  kit?: KitSchemaId;
}>;

export type RuleScope = "common" | "dashboard" | "app";

export type Dispatch =
  | Readonly<{ kind: "blocked"; reason: BlockReason }>
  | Readonly<{ kind: "lengths-only" }>
  | Readonly<{ kind: "rule"; scope: RuleScope; rule: PayloadRule | null }>;

export type DispatchInput = Readonly<{
  cla: number;
  key: string;
  app: string | null;
  deviceApps: readonly string[];
  trackedApp: string | null;
  trackedOs: boolean;
}>;

const COMMON_CLA = 0xb0;
const BITCOIN_APPS: ReadonlySet<string> = new Set(["Bitcoin", "Bitcoin Test"]);

const range = (prefix: string, from: number, to: number, reason: BlockReason) =>
  Array.from(
    { length: to - from + 1 },
    (_, index) => [`${prefix}${(from + index).toString(16).padStart(2, "0")}`, reason] as const,
  );

export const GLOBAL_HARD_BLOCKS: ReadonlyMap<string, BlockReason> = new Map([
  ...range("e0", 0x50, 0x53, "SecureChannel"),
  ["e0d2", "DeviceName"],
  ["e0d4", "DeviceName"],
  ...range("e0", 0x60, 0x63, "LockScreen"),
  ["e065", "LockScreen"],
  ["e066", "LockScreen"],
  ...range("e0", 0x6a, 0x6f, "AppStorage"),
  ["e02e", "Contacts"],
  ["b010", "Contacts"],
  ["f801", "BitcoinInterrupted"],
  ["e102", "WalletPolicy"],
]);

const BITCOIN_HARD_BLOCKS: ReadonlyMap<string, BlockReason> = new Map([
  ["e042", "BitcoinTx"],
  ["e044", "BitcoinTx"],
  ["e048", "BitcoinTx"],
  ["e04a", "BitcoinTx"],
]);

const APP_WIDE_BLOCKS: ReadonlyMap<string, BlockReason> = new Map([
  ["Exchange", "ExchangeApp"],
  ["Ledger Sync", "LedgerSync"],
]);

const DATA_RULE = { opaqueClass: "Data" } as const;

export const COMMON_RULES: ReadonlyMap<string, PayloadRule> = new Map([
  [
    "b001",
    { ...DATA_RULE, request: noData, response: appAndVersionResponse, kit: "appAndVersion" },
  ],
  ["b0a7", { ...DATA_RULE, request: noData, response: noData, kit: "void" }],
]);

export const DASHBOARD_RULES: ReadonlyMap<string, PayloadRule> = new Map([
  ["e001", { ...DATA_RULE, request: noData, response: lengthOnly, kit: "osVersion" }],
  ["e010", { ...DATA_RULE, request: batteryRequest, response: batteryResponse, kit: "battery" }],
  ["e0d8", { ...DATA_RULE, request: openAppRequest, response: noData, kit: "void" }],
  ["e0de", { ...DATA_RULE, request: noData, response: lengthOnly, kit: "listApps" }],
  ["e0df", { ...DATA_RULE, request: noData, response: lengthOnly, kit: "listApps" }],
  ["e064", { ...DATA_RULE, request: noData, response: lengthOnly }],
]);

const ETHEREUM_RULES: ReadonlyMap<string, PayloadRule> = new Map([
  [
    "e002",
    {
      ...DATA_RULE,
      request: ethGetAddressRequest,
      response: ethGetAddressResponse,
      kit: "ethAddress",
    },
  ],
  [
    "e004",
    {
      opaqueClass: "TxData",
      request: ethSignTransactionRequest,
      response: signatureResponse,
      kit: "signature",
    },
  ],
  [
    "e006",
    {
      ...DATA_RULE,
      request: noData,
      response: ethAppConfigurationResponse,
      kit: "ethAppConfiguration",
    },
  ],
  [
    "e008",
    {
      opaqueClass: "Message",
      request: ethPersonalMessageRequest,
      response: signatureResponse,
      kit: "signature",
    },
  ],
]);

const SOLANA_RULES: ReadonlyMap<string, PayloadRule> = new Map([
  [
    "e005",
    {
      ...DATA_RULE,
      request: solanaPubKeyRequest,
      response: solanaPubKeyResponse,
      kit: "solanaPubKey",
    },
  ],
]);

const BITCOIN_RULES: ReadonlyMap<string, PayloadRule> = new Map([
  [
    "e100",
    { ...DATA_RULE, request: btcExtendedPubkeyRequest, response: btcExtendedPubkeyResponse },
  ],
  ["e105", { ...DATA_RULE, request: noData, response: fingerprintResponse }],
]);

export const APP_RULES: ReadonlyMap<string, ReadonlyMap<string, PayloadRule>> = new Map([
  ["Ethereum", ETHEREUM_RULES],
  ["Solana", SOLANA_RULES],
  ["Bitcoin", BITCOIN_RULES],
]);

function hardBlock({ key, app, deviceApps }: DispatchInput): BlockReason | undefined {
  const apps = app === null ? deviceApps : [app, ...deviceApps];
  const bitcoinBlock = apps.some(name => BITCOIN_APPS.has(name))
    ? BITCOIN_HARD_BLOCKS.get(key)
    : undefined;
  const appWideBlock = apps
    .map(name => APP_WIDE_BLOCKS.get(name))
    .find(reason => reason !== undefined);
  return GLOBAL_HARD_BLOCKS.get(key) ?? bitcoinBlock ?? appWideBlock;
}

export function dispatchExchange(input: DispatchInput): Dispatch {
  const blockReason = hardBlock(input);
  if (blockReason) return { kind: "blocked", reason: blockReason };
  if (input.cla === COMMON_CLA) {
    return { kind: "rule", scope: "common", rule: COMMON_RULES.get(input.key) ?? null };
  }
  if (input.trackedOs) {
    const rule = DASHBOARD_RULES.get(input.key);
    return rule
      ? { kind: "rule", scope: "dashboard", rule }
      : { kind: "blocked", reason: "Dashboard" };
  }
  if (input.trackedApp === null) return { kind: "lengths-only" };
  const rule = APP_RULES.get(input.trackedApp)?.get(input.key) ?? null;
  return { kind: "rule", scope: "app", rule };
}
