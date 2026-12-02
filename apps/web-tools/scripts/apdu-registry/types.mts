import type { ApduRegistry } from "../../src/pages/logsviewer-apdus/types.ts";

export type Io = {
  readText(path: string): string | undefined;
  exists(path: string): boolean;
  isDirectory(path: string): boolean;
  listDir(path: string): string[];
  realpath(path: string): string;
  writeFileAtomic(path: string, content: string): void;
  loadModule(path: string): unknown;
};

export type DependencyMap = Record<string, string>;

export type PackageManifest = {
  name: string;
  version: string;
  exports?: unknown;
  module?: string;
  main?: string;
  dependencies?: DependencyMap;
  devDependencies?: DependencyMap;
  peerDependencies?: DependencyMap;
  optionalDependencies?: DependencyMap;
};

export type WorkspacePackage = { dir: string; manifest: PackageManifest };

export type InstalledPackage = {
  name: string;
  version: string;
  dir: string;
  workspace: boolean;
  manifest: PackageManifest;
};

export type FindingCode =
  | "kit-not-installed"
  | "stale-install"
  | "multiple-versions"
  | "no-source-maps"
  | "missing-sources-content"
  | "kit-without-commands"
  | "kit-without-app-name"
  | "commands-regression"
  | "stub-command"
  | "masked-value"
  | "unmapped-hw-package"
  | "stale-hw-mapping"
  | "hw-package-without-sends"
  | "npm-base-unavailable"
  | "legacy-regression"
  | "dmk-log-format"
  | "dashboard-names-missing"
  | "generic-status-unavailable"
  | "sentinel-missing"
  | "unresolved-site";

export type FindingLevel = "error" | "warning";

export type Finding = {
  level: FindingLevel;
  code: FindingCode;
  origin: string;
  file: string;
  line: number;
  message: string;
};

export type Pair = { cla: number; ins: number; p1?: number[]; p2?: number[] };

export type VirtualPackage = {
  name: string;
  version: string;
  root: string;
  files: Map<string, string>;
  entry?: string;
  mapCount: number;
  emptyMaps: number;
  missingContent: string[];
};

export type ExtractedCommand = {
  origin: string;
  name: string;
  file: string;
  line: number;
  pairs: Pair[];
  triggersDisconnection: boolean;
  stub: boolean;
  statusMessages: Record<string, string>;
};

export type LegacySend = {
  origin: string;
  file: string;
  line: number;
  label: string;
  pairs: Pair[];
  triggersDisconnection: boolean;
};

export type DeviceApps = readonly string[] | "os";

export type LegacyOrigin = {
  origin: string;
  dir: string;
  version?: string;
  apps?: DeviceApps;
  hwPackage: boolean;
  packageName?: string;
  files: Map<string, string>;
  installed?: VirtualPackage;
};

export type InstalledLegacyOrigin = LegacyOrigin & { installed: VirtualPackage };

export type GeneratorOptions = {
  packageDir: string;
  io: Io;
  env: Record<string, string | undefined>;
  check: boolean;
};

export type GeneratorReport = {
  outFile: string;
  written: boolean;
  registry: ApduRegistry;
  findings: Finding[];
  summary: string[];
};
