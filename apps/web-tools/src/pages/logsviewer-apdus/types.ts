export type DmkLogFormat = {
  willSendPrefix: string;
  sentPrefix: string;
  receivedPrefix: string;
  exchangeDataType: string;
  sendCommandPrefix: string;
  sendCommandResult: string;
  sendCommandError: string;
  actionInput: string;
  intentCompleted: string;
};

export type ApduCommandEntry = {
  name: string;
  origin: string;
  p1?: number[];
  p2?: number[];
  triggersDisconnection?: true;
  statusMessages?: Record<string, string>;
};

export type ApduCommandTable = Record<string, ApduCommandEntry[]>;

export type ApduRegistrySource = {
  origin: string;
  kind: "dmk-kit" | "legacy";
  version?: string;
  layer: "os" | "app" | "cross-app";
  apps: string[];
  commands: number;
  unresolved: number;
};

export type ApduRegistryDiagnostic = {
  level: "warning";
  code: string;
  origin: string;
  file: string;
  line: number;
  reason: string;
};

export type ApduRegistry = {
  sources: ApduRegistrySource[];
  logFormat: DmkLogFormat;
  dashboardNames: string[];
  logTagApps: Record<string, string>;
  common: ApduCommandTable;
  dashboard: ApduCommandTable;
  apps: Record<string, ApduCommandTable>;
  crossApp: ApduCommandTable;
  statusMessages: {
    global: Record<string, string>;
    generic: Record<string, string>;
    byOrigin: Record<string, Record<string, string>>;
  };
  diagnostics: ApduRegistryDiagnostic[];
};

export type ApduSourceLog = {
  index: number;
  type?: unknown;
  message?: unknown;
  timestamp?: unknown;
  date?: unknown;
  id?: unknown;
  data?: unknown;
};

export type KitResult =
  | { status: "SUCCESS"; data: unknown }
  | { status: "ERROR"; tag?: string; errorCode?: string; message?: string };

export type RawExchange = {
  id: string;
  channel: string;
  sessionId?: string;
  logIndices: number[];
  time?: number;
  request?: string;
  response?: string;
  transportError?: string;
};

export type LogEvent =
  | { kind: "exchange"; exchange: RawExchange }
  | { kind: "hint"; name: string; logIndex: number }
  | { kind: "result"; result: KitResult }
  | { kind: "context"; kitApp?: string; actionApp?: string }
  | { kind: "intentEnd" };

export type ParsedApdu = {
  cla: number;
  ins: number;
  p1: number;
  p2: number;
  data: number[];
  key: string;
};

export type ParsedResponse = { data: number[]; statusWord: string };

export type AppCertainty = "observed" | "assumed" | "unknown";

export type AppState = {
  name?: string;
  library?: string;
  version?: string;
  certainty: AppCertainty;
};

export type LineRange = { from: number; to: number };

export type AppEvidence = "tracked" | "inferred";

export type ApduLayer = "os" | "app" | "unknown";

export type NameSource = "log" | "registry" | "guess" | "generic";

export type Outcome =
  | "ok"
  | "rejected"
  | "locked"
  | "app-missing"
  | "unsupported"
  | "error"
  | "no-response";

export type StatusMessage = { message: string; sources: string[] };

export type DecodedExchange = {
  raw: RawExchange;
  apdu?: ParsedApdu;
  response?: ParsedResponse;
  openApp: AppState;
  osVersion?: string;
  tableApp?: string;
  appEvidence: AppEvidence;
  layer: ApduLayer;
  appLabel: string;
  name: string;
  nameSource: NameSource;
  candidates: string[];
  logHint?: string;
  entries: ApduCommandEntry[];
  kitResult?: KitResult;
  outcome: Outcome;
  statusLabel: string;
  statusDetails: StatusMessage[];
  chunk?: { index: number; total: number };
  sentence: string;
};

export type ExchangeGroupKind = "single" | "chunks" | "repeat" | "series";

export type ExchangeGroup = {
  id: string;
  kind: ExchangeGroupKind;
  items: DecodedExchange[];
  sentence: string;
  outcome: Outcome;
};

export type DecodeMode = "structured" | "text" | "legacy" | "mixed" | "empty";

export type DecodedApduLogs = {
  mode: DecodeMode;
  exchanges: DecodedExchange[];
  groups: ExchangeGroup[];
  notices: string[];
};

export type DecodeDeps = {
  registry: ApduRegistry;
  aliasApp: (deviceAppName: string) => string | undefined;
};
