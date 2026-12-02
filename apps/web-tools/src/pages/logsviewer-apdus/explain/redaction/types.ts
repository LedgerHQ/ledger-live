import type { ApduRegistry, ExchangeGroup } from "../../types";

export type PlaceholderClass =
  | "Address"
  | "PubKey"
  | "ChainCode"
  | "Xpub"
  | "Fingerprint"
  | "Signature"
  | "TxData"
  | "Message"
  | "ChainId"
  | "AppName"
  | "Version"
  | "Data";

export type PathLevelClass =
  | "Purpose"
  | "Coin"
  | "Acct"
  | "Chg"
  | "Idx"
  | "Lvl6"
  | "Lvl7"
  | "Lvl8"
  | "Lvl9"
  | "Lvl10";

export type BlockReason =
  | "SecureChannel"
  | "DeviceName"
  | "LockScreen"
  | "AppStorage"
  | "Contacts"
  | "BitcoinInterrupted"
  | "BitcoinTx"
  | "WalletPolicy"
  | "ExchangeApp"
  | "LedgerSync"
  | "Dashboard";

export type SecretDomain = "bytes" | "text";

export type Canonical = Readonly<{
  domain: SecretDomain;
  bytes: Uint8Array;
  display: string;
}>;

export type PathSegment =
  | Readonly<{ kind: "literal"; text: string }>
  | Readonly<{
      kind: "level";
      cls: PathLevelClass;
      level: number;
      value: number;
      hardened: boolean;
    }>;

export type LiteralValue = string | number | boolean | null;

export type PNode =
  | Readonly<{ t: "lit"; v: LiteralValue; declassified?: true }>
  | Readonly<{ t: "secret"; cls: PlaceholderClass; value: Canonical }>
  | Readonly<{ t: "path"; segments: readonly PathSegment[] }>
  | Readonly<{ t: "obj"; entries: readonly (readonly [string, PNode])[] }>
  | Readonly<{ t: "arr"; items: readonly PNode[] }>;

export type Fields = readonly (readonly [string, PNode])[];

export type Coverage = "decoded" | "opaque" | "lengths-only" | "blocked" | "malformed";

export type BlockCount = Readonly<{ reason: BlockReason; count: number }>;

export type Truncation = Readonly<{
  omittedItems: number;
  omittedExchanges: number;
  after: number;
  before: number;
}>;

export type ProjectionStats = Readonly<{
  exchanges: number;
  items: number;
  lengthsOnly: number;
  blocked: readonly BlockCount[];
  truncation: Truncation | null;
}>;

export type Projection = Readonly<{
  root: PNode;
  apps: readonly string[];
  rawData: readonly Uint8Array[];
  declassified: readonly string[];
  stats: ProjectionStats;
}>;

export type ProjectionInput = Readonly<{
  groups: readonly ExchangeGroup[];
  registry: ApduRegistry;
  deviceModelId?: string | null;
}>;

export type Projector = (input: ProjectionInput) => Projection;

export type RedactedJson =
  | LiteralValue
  | readonly RedactedJson[]
  | { readonly [key: string]: RedactedJson };

export type HmacSign = (message: Uint8Array) => Promise<Uint8Array>;

export type SignerFactory = () => Promise<HmacSign | null>;

export type Pseudonymised = Readonly<{
  payload: RedactedJson;
  rehydration: ReadonlyMap<string, string>;
}>;

export type CanaryRuleId =
  | "R1"
  | "R2"
  | "R3"
  | "R4"
  | "R5"
  | "R6"
  | "R7"
  | "R8"
  | "R9"
  | "R10"
  | "R11"
  | "R12"
  | "R13"
  | "R14"
  | "R15"
  | "R16"
  | "R17"
  | "R18"
  | "R19"
  | "R20"
  | "R21"
  | "R22"
  | "R23"
  | "scanner-error";

export type CanaryHit = Readonly<{
  rule: CanaryRuleId;
  where: "copyText" | "selection";
  excerpt: string;
}>;

export type CanaryResult =
  | Readonly<{ ok: true }>
  | Readonly<{ ok: false; hits: readonly CanaryHit[] }>;

export type BlockedReason = "empty" | "unsupported" | "internal" | "leak-scan" | "too-large";

export type SystemParts = readonly [string] | readonly [string, string];

export type PreparedRequest = Readonly<{
  system: SystemParts;
  prompt: string;
  copyText: string;
  exchanges: number;
  items: number;
  omittedItems: number;
  chars: number;
}>;

export type PrepareNotes = Readonly<{
  lengthsOnly: number;
  blocked: readonly BlockCount[];
  truncated: Readonly<{ omittedItems: number; omittedExchanges: number }> | null;
}>;

export type EditableParts = Readonly<{ system: SystemParts; prompt: string }>;

export type PrepareReady = Readonly<{
  status: "ready";
  request: PreparedRequest;
  rescan: (parts: EditableParts, apiKey: string | null) => CanaryResult;
  rehydration: ReadonlyMap<string, string>;
  notes: PrepareNotes;
}>;

export type PrepareBlocked = Readonly<{
  status: "blocked";
  reason: BlockedReason;
  hits: readonly CanaryHit[];
}>;

export type PrepareResult = PrepareReady | PrepareBlocked;

export type ExplainInput = Readonly<{
  groups: readonly ExchangeGroup[];
  registry: ApduRegistry;
  deviceModelId?: string | null;
  apiKey?: string | null;
}>;

export type PrepareDeps = Readonly<{
  createSigner?: SignerFactory;
  projector?: Projector;
}>;
