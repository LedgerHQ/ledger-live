import { createAppAliases, type AppAliasCurrency } from "../apps";
import type { ApduRegistry, DecodeDeps, DmkLogFormat } from "../types";

export const DMK_ORIGIN = "@ledgerhq/device-management-kit";
export const ETH_KIT_ORIGIN = "@ledgerhq/device-signer-kit-ethereum";
export const SOLANA_KIT_ORIGIN = "@ledgerhq/device-signer-kit-solana";
export const COSMOS_KIT_ORIGIN = "@ledgerhq/device-signer-kit-cosmos";
export const CONTACTS_KIT_ORIGIN = "@ledgerhq/device-contacts-kit";
export const ETH_LEGACY_ORIGIN = "hw-app-eth";
export const BTC_LEGACY_ORIGIN = "hw-app-btc";
export const EXCHANGE_LEGACY_ORIGIN = "hw-app-exchange";
export const COSMOS_LEGACY_ORIGIN = "hw-app-cosmos";
export const BOLOS_LEGACY_ORIGIN = "hw-bolos";

export const LOG_FORMAT_FIXTURE: DmkLogFormat = {
  willSendPrefix: "[will send APDU] ~...> ",
  sentPrefix: "[exchange] => ",
  receivedPrefix: "[exchange] <= ",
  exchangeDataType: "apdu-exchange",
  sendCommandPrefix: "[sendCommand] ",
  sendCommandResult: "[sendCommand] result",
  sendCommandError: "[sendCommand] error",
  actionInput: "[XStateDeviceAction] Input",
  intentCompleted: "Intent completed",
};

export const REGISTRY_FIXTURE: ApduRegistry = {
  sources: [
    {
      origin: DMK_ORIGIN,
      kind: "dmk-kit",
      version: "1.13.0",
      layer: "os",
      apps: [],
      commands: 5,
      unresolved: 0,
    },
    {
      origin: ETH_KIT_ORIGIN,
      kind: "dmk-kit",
      version: "1.18.3",
      layer: "app",
      apps: ["Ethereum"],
      commands: 6,
      unresolved: 0,
    },
    {
      origin: SOLANA_KIT_ORIGIN,
      kind: "dmk-kit",
      version: "1.16.0",
      layer: "app",
      apps: ["Solana"],
      commands: 3,
      unresolved: 0,
    },
    {
      origin: COSMOS_KIT_ORIGIN,
      kind: "dmk-kit",
      version: "1.0.1",
      layer: "app",
      apps: ["Cosmos"],
      commands: 1,
      unresolved: 0,
    },
    {
      origin: CONTACTS_KIT_ORIGIN,
      kind: "dmk-kit",
      version: "0.5.0",
      layer: "cross-app",
      apps: [],
      commands: 1,
      unresolved: 0,
    },
    {
      origin: ETH_LEGACY_ORIGIN,
      kind: "legacy",
      layer: "app",
      apps: ["Ethereum"],
      commands: 3,
      unresolved: 1,
    },
    {
      origin: BTC_LEGACY_ORIGIN,
      kind: "legacy",
      layer: "app",
      apps: ["Bitcoin"],
      commands: 1,
      unresolved: 0,
    },
    {
      origin: EXCHANGE_LEGACY_ORIGIN,
      kind: "legacy",
      layer: "app",
      apps: ["Exchange"],
      commands: 2,
      unresolved: 0,
    },
    {
      origin: COSMOS_LEGACY_ORIGIN,
      kind: "legacy",
      layer: "app",
      apps: ["Cosmos"],
      commands: 1,
      unresolved: 0,
    },
    {
      origin: BOLOS_LEGACY_ORIGIN,
      kind: "legacy",
      layer: "os",
      apps: [],
      commands: 1,
      unresolved: 0,
    },
  ],
  logFormat: LOG_FORMAT_FIXTURE,
  dashboardNames: ["BOLOS", "OLOS", "OLOS\u0000"],
  logTagApps: { SignerEth: "Ethereum", SignerSolana: "Solana", SignerOrphan: "Orphan" },
  common: {
    b001: [{ name: "getAppAndVersion", origin: DMK_ORIGIN }],
    b0a7: [{ name: "closeApp", origin: DMK_ORIGIN, triggersDisconnection: true }],
  },
  dashboard: {
    e001: [{ name: "getOsVersion", origin: DMK_ORIGIN }],
    e010: [{ name: "getBatteryStatus", origin: DMK_ORIGIN }],
    e0d8: [
      {
        name: "openApp",
        origin: DMK_ORIGIN,
        triggersDisconnection: true,
        statusMessages: { "6807": "Unknown application name" },
      },
    ],
    e0de: [{ name: "listApps", origin: BOLOS_LEGACY_ORIGIN }],
  },
  apps: {
    Ethereum: {
      e002: [
        { name: "getAddress", origin: ETH_KIT_ORIGIN },
        { name: "getAddress", origin: ETH_LEGACY_ORIGIN },
      ],
      e004: [
        { name: "signTransaction", origin: ETH_KIT_ORIGIN, p2: [0] },
        { name: "storeTransaction", origin: ETH_KIT_ORIGIN, p2: [1] },
        { name: "startTransaction", origin: ETH_KIT_ORIGIN, p2: [2] },
        { name: "signTransaction", origin: ETH_LEGACY_ORIGIN },
      ],
      e006: [{ name: "getAppConfiguration", origin: ETH_KIT_ORIGIN }],
      e010: [{ name: "SetWithdrawalIndex", origin: ETH_LEGACY_ORIGIN }],
      e020: [
        { name: "getChallenge", origin: ETH_KIT_ORIGIN, p1: [0] },
        { name: "provideTrustedName", origin: ETH_KIT_ORIGIN, p1: [1] },
      ],
    },
    Solana: {
      e005: [{ name: "getPubkey", origin: SOLANA_KIT_ORIGIN }],
      e006: [{ name: "getAppConfiguration", origin: SOLANA_KIT_ORIGIN }],
      e007: [
        {
          name: "signTransaction",
          origin: SOLANA_KIT_ORIGIN,
          statusMessages: { "6a81": "Invalid off-chain message format" },
        },
      ],
    },
    Exchange: {
      e003: [{ name: "startNewTransaction", origin: EXCHANGE_LEGACY_ORIGIN }],
      e00a: [
        {
          name: "signCoinTransaction",
          origin: EXCHANGE_LEGACY_ORIGIN,
          triggersDisconnection: true,
        },
      ],
    },
    Bitcoin: {
      e040: [{ name: "getWalletPublicKey", origin: BTC_LEGACY_ORIGIN }],
    },
    Cosmos: {
      "5502": [
        {
          name: "sign",
          origin: COSMOS_KIT_ORIGIN,
          statusMessages: { "6986": "Command not allowed" },
        },
        { name: "sign", origin: COSMOS_LEGACY_ORIGIN },
      ],
    },
  },
  crossApp: {
    e02e: [{ name: "renameContact", origin: CONTACTS_KIT_ORIGIN }],
  },
  statusMessages: {
    global: {
      "5501": "Action refused on device.",
      "5515": "Device is locked.",
      "6d00": "INS not supported",
      "6e00": "CLA not supported",
    },
    generic: {
      "6807": "Unknown application",
      "6982": "Security status not satisfied (dongle locked or have invalid access rights)",
      "6985": "Condition of use not satisfied (denied by the user?)",
      "6a80": "Incorrect data",
    },
    byOrigin: {
      [COSMOS_LEGACY_ORIGIN]: { "6986": "Cancel" },
      [ETH_KIT_ORIGIN]: { "6a80": "Invalid data received" },
    },
  },
  diagnostics: [
    {
      level: "warning",
      code: "unresolved-site",
      origin: ETH_LEGACY_ORIGIN,
      file: "src/Eth.ts",
      line: 42,
      reason: "INS comes from a runtime value",
    },
    {
      level: "warning",
      code: "kit-not-installed",
      origin: "@ledgerhq/device-signer-kit-aleo",
      file: "",
      line: 0,
      reason: 'add "@ledgerhq/device-signer-kit-aleo": "catalog:" to devDependencies',
    },
  ],
};

export const CURRENCIES_FIXTURE: ReadonlyArray<AppAliasCurrency> = [
  { family: "bitcoin", managerAppName: "Bitcoin" },
  { family: "bitcoin", managerAppName: "Litecoin" },
  { family: "evm", managerAppName: "Ethereum" },
  { family: "evm", managerAppName: "Ethereum Classic" },
  { family: "solana", managerAppName: "Solana" },
];

export const DECODE_DEPS_FIXTURE: DecodeDeps = {
  registry: REGISTRY_FIXTURE,
  aliasApp: createAppAliases(CURRENCIES_FIXTURE, new Set(Object.keys(REGISTRY_FIXTURE.apps))),
};
