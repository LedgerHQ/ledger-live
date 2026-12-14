// Bundled into the preload: keep it to types and constants.

import type { DomainCheckViolation } from "@ledgerhq/live-common/wallet-api/manifestDomainReport";

/** Bump on every shape change of `LedgerBridge` or `Bootstrap` respectively. */
export const BRIDGE_VERSION = 12;
export const BOOTSTRAP_VERSION = 4;

export type Serializable =
  | null
  | boolean
  | number
  | string
  | Serializable[]
  | { [key: string]: Serializable };

export type Bootstrap = {
  version: typeof BOOTSTRAP_VERSION;
  /** Unfiltered (E2E and debug flags read arbitrary keys), minus `CARD_SESSION_BOOTSTRAP`. */
  env: Record<string, string | undefined>;
  os: {
    type: string;
    release: string;
    platform: string;
    hostname: string;
  };
  paths: {
    userData: string;
    home: string;
  };
  appDirname: string;
  distributionChannel: "mac-app-store" | "windows-store" | "direct";
  /** Live App storage, in its own file: the legacy one may hold values another store wrote. */
  liveAppStore: Record<string, unknown>;
};

export type DbBridge = {
  getKey(ns: string, keyPath: string, defaultValue?: unknown): Promise<unknown>;
  setKey(ns: string, keyPath: string, value: Serializable): Promise<void>;
  hasEncryptionKey(ns: string, keyPath: string): Promise<boolean>;
  /** `currentEncryptionKey` is required while a key is held: main rejects a rekey without it. */
  setEncryptionKey(encryptionKey: string, currentEncryptionKey?: string): Promise<void>;
  removeEncryptionKey(currentEncryptionKey?: string): Promise<void>;
  isEncryptionKeyCorrect(encryptionKey: string): Promise<boolean>;
  hasBeenDecrypted(): Promise<boolean>;
  saveNow(ns: string): Promise<void>;
  resetAll(): Promise<void>;
  reload(): Promise<void>;
  cleanCache(): Promise<void>;
  /** Main waits until `callback` settles, or until its timeout, before the app quits. */
  onFlushRequest(callback: () => Promise<void>): Unsubscribe;
};

/** A closure: listener identity does not survive the bridge, so removeListener would no-op. */
export type Unsubscribe = () => void;

export type UpdaterStatusEvent = {
  status: string;
  payload?: { percent?: number; version?: string };
};

export type UpdaterBridge = {
  init(): void;
  quitAndInstall(): void;
  onStatus(callback: (event: UpdaterStatusEvent) => void): Unsubscribe;
};

export type DeeplinkBridge = {
  open(url: string): void;
  onOpen(callback: (url: string) => void): Unsubscribe;
};

/** The Live App <webview> preload channels: Wallet API / Platform API, and the dapp provider. */
export const WEBVIEW_BRIDGE_CHANNELS = ["webviewToParent", "dappToParent"] as const;
export type WebviewBridgeChannel = (typeof WEBVIEW_BRIDGE_CHANNELS)[number];

/** A Live App message that main accepted: sent by the guest main frame, on an allowed origin. */
export type WebviewBridgeMessage = {
  /** WebContents id of the <webview> guest */
  guestId: number;
  /** Origin of the guest main frame when it sent the message, as seen by main */
  origin: string;
  channel: WebviewBridgeChannel;
  message: unknown;
};

export type WebviewAnalyticsEvent = {
  eventName: string;
  eventProperties?: Record<string, unknown>;
  manifestId: string;
  timestamp: number;
};

export type WebviewBridge = {
  /** Live App domain check violations seen by main, once per guest, origin and outcome. */
  onDomainCheckViolation(callback: (violation: DomainCheckViolation) => void): Unsubscribe;
  /** Live App bridge messages that main accepted, for the guest's embedder. */
  onMessage(callback: (message: WebviewBridgeMessage) => void): Unsubscribe;
  /** Live App Segment analytics events intercepted by main from guest requests. */
  onAnalyticsEvent(callback: (event: WebviewAnalyticsEvent) => void): Unsubscribe;
};

export type SaveRequest = {
  options: Electron.SaveDialogOptions;
  /** Honoured only when PLAYWRIGHT_RUN is set in main. */
  e2ePath?: string;
};

export type SaveOutcome = "saved" | "canceled" | "failed";

export type AppBridge = {
  reload(): void;
  relaunch(): void;
  quit(): void;
  show(): void;
};

export type FilesBridge = {
  /** Pre-stringified: the logs hold circular references the bridge cannot carry. */
  saveLogs(request: SaveRequest, logsJson: string): Promise<SaveOutcome>;
  exportOperations(request: SaveRequest, csv: string): Promise<SaveOutcome>;
  openUserDataDirectory(): Promise<unknown>;
};

export type PowerBridge = {
  keepScreenAwake(): Promise<number>;
  release(blockerId?: number): Promise<void>;
};

export type StoreBridge = {
  set(key: string, value: unknown): Promise<void>;
  clear(): Promise<void>;
  /** Deletes Live App storage written before keys were namespaced: it is never read. */
  clearLegacy(): Promise<void>;
};

/** Its own group, so the lint guardrail matching on a `shell` object still sees the facade. */
export type ShellBridge = {
  openExternal(url: string): void;
};

export type SystemBridge = {
  /** Compared in main so renderer code never reads the clipboard; null when it cannot be read. */
  clipboardMatchesText(expected: string): Promise<boolean | null>;
  setVisualZoomLevelLimits(minimum: number, maximum: number): void;
  getResourceUsage(): Electron.ResourceUsage | undefined;
  setWindowBackgroundColor(color: string): void;
};

export type ZcashBridge = {
  invoke(channel: string, args: unknown): Promise<unknown>;
  subscribe(channel: string, callback: (payload: unknown) => void): Unsubscribe;
};

/** Hands over `CARD_SESSION_BOOTSTRAP` once per page load, in dev and E2E only. */
export type CardSessionBridge = {
  takeBootstrap(): Promise<string | null>;
};

export type LedgerBridge = {
  version: typeof BRIDGE_VERSION;
  bootstrap: Bootstrap;
  shell: ShellBridge;
  system: SystemBridge;
  zcash: ZcashBridge;
  db: DbBridge;
  updater: UpdaterBridge;
  deeplink: DeeplinkBridge;
  webview: WebviewBridge;
  app: AppBridge;
  files: FilesBridge;
  power: PowerBridge;
  store: StoreBridge;
  cardSession: CardSessionBridge;
};

// Every channel is listed here: a generic invoke passthrough would expose all of main,
// including setEncryptionKey + isEncryptionKeyCorrect, an offline oracle on the account db.
export const CHANNELS = {
  bootstrap: "bootstrap",
  storeSet: "lld-store:set",
  storeClear: "lld-store:clear",
  storeClearLegacy: "lld-store:clear-legacy",
  getKey: "getKey",
  setKey: "setKey",
  hasEncryptionKey: "hasEncryptionKey",
  setEncryptionKey: "setEncryptionKey",
  removeEncryptionKey: "removeEncryptionKey",
  isEncryptionKeyCorrect: "isEncryptionKeyCorrect",
  hasBeenDecrypted: "hasBeenDecrypted",
  saveNow: "saveNow",
  resetAll: "resetAll",
  reload: "reload",
  cleanCache: "cleanCache",
  flushWrites: "flushWrites",
  flushWritesDone: "flushWritesDone",
  updater: "updater",
  deepLinking: "deep-linking",
  webviewDomainCheckViolation: "webview:domain-check-violation",
  webviewAnalyticsEvent: "webview:analytics-event",
  appReload: "app-reload",
  appRelaunch: "app-relaunch",
  appQuit: "app-quit",
  showApp: "show-app",
  saveLogs: "save-logs",
  exportOperations: "export-operations",
  openUserDataDirectory: "openUserDataDirectory",
  keepScreenAwake: "activate-keep-screen-awake",
  releaseScreenAwake: "deactivate-keep-screen-awake",
  openExternal: "shell:open-external",
  clipboardMatchesText: "clipboard:matches-text",
  cardSessionBootstrap: "card-session:bootstrap",
  // Live App <webview> guest -> main, then main -> the guest's embedder.
  webviewBridgeMessage: "webview-bridge:message",
  setBackgroundColor: "set-background-color",
  // Sent by the preload itself, outside the bridge.
  reloadRenderer: "reloadRenderer",
  readyToShow: "ready-to-show",
} as const;
