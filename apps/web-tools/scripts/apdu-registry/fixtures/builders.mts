import { posix } from "node:path";
import { DMK_LOG_FORMAT } from "../dmkLogFormat.mts";
import type { PackageManifest } from "../types.mts";
import type { MemoryIoInput } from "./memoryIo.mts";

export const ROOT = "/repo";
export const WEB_TOOLS = `${ROOT}/apps/web-tools`;
export const STORE = `${ROOT}/node_modules/.pnpm`;
export const DMK = "@ledgerhq/device-management-kit";
export const ETH_KIT = "@ledgerhq/device-signer-kit-ethereum";
export const HW_TRANSPORT = "@ledgerhq/hw-transport";

export type KitLayout = "src" | "internal" | "api";

export type FileTree = Record<string, string>;

export function manifestJson(manifest: Partial<PackageManifest> & Record<string, unknown>): string {
  return JSON.stringify(manifest, null, 2);
}

export function makeSourceMap(
  sources: string[],
  sourcesContent?: (string | null)[],
  sourceRoot?: string,
): string {
  return JSON.stringify({ version: 3, sources, sourcesContent, sourceRoot, mappings: "" });
}

function mapPathOf(sourcePath: string, layout: KitLayout): string {
  const compiled = layout === "src" ? sourcePath : sourcePath.replace(/^src\//, "");
  return `lib/esm/${compiled.replace(/\.tsx?$/, ".js.map")}`;
}

export function kitSource(
  dir: string,
  layout: KitLayout,
  sourcePath: string,
  content: string,
): FileTree {
  const mapPath = mapPathOf(sourcePath, layout);
  const relativeSource = posix.relative(posix.dirname(mapPath), sourcePath);
  return { [`${dir}/${mapPath}`]: makeSourceMap([relativeSource], [content]) };
}

export type KitPackageSpec = {
  dir: string;
  name: string;
  version: string;
  layout: KitLayout;
  files: FileTree;
  manifest?: Partial<PackageManifest>;
};

export function makeKitPackage(spec: KitPackageSpec): FileTree {
  const tree: FileTree = {
    [`${spec.dir}/package.json`]: manifestJson({
      name: spec.name,
      version: spec.version,
      exports: { ".": { import: "./lib/esm/index.js", require: "./lib/cjs/index.js" } },
      ...spec.manifest,
    }),
  };
  for (const [sourcePath, content] of Object.entries(spec.files)) {
    Object.assign(tree, kitSource(spec.dir, spec.layout, sourcePath, content));
  }
  return tree;
}

export function storeDir(name: string, version: string): string {
  return `${STORE}/${name.replace("/", "+")}@${version}/node_modules/${name}`;
}

export function dmkFiles(): FileTree {
  return {
    "index.ts": 'export * from "./src/index";\n',
    "src/index.ts": [
      'export { ApduBuilder } from "@api/apdu/ApduBuilder";',
      'export { GetAppAndVersionCommand } from "@api/command/os/GetAppAndVersionCommand";',
      'export { OpenAppCommand } from "@api/command/os/OpenAppCommand";',
      "",
    ].join("\n"),
    "src/api/apdu/ApduBuilder.ts": [
      "export type ApduBuilderArgs = { cla: number; ins: number; p1: number; p2: number };",
      "export class ApduBuilder {",
      "  constructor(readonly args: ApduBuilderArgs) {}",
      "  build() { return this.args; }",
      "}",
      "",
    ].join("\n"),
    "src/api/command/Command.ts": [
      "export abstract class Command {",
      "  abstract readonly name: string;",
      "  abstract getApdu(): unknown;",
      "}",
      "",
    ].join("\n"),
    "src/api/command/os/GetAppAndVersionCommand.ts": [
      'import { ApduBuilder } from "@api/apdu/ApduBuilder";',
      "export class GetAppAndVersionCommand {",
      '  readonly name = "getAppAndVersion";',
      "  getApdu() {",
      "    return new ApduBuilder({ cla: 0xb0, ins: 0x01, p1: 0x00, p2: 0x00 }).build();",
      "  }",
      "}",
      "",
    ].join("\n"),
    "src/api/command/os/OpenAppCommand.ts": [
      'import { ApduBuilder } from "@api/apdu/ApduBuilder";',
      "const OPEN_APP_ERRORS = {",
      '  "6807": { message: "Unknown application name" },',
      "};",
      "export class OpenAppCommand {",
      '  readonly name = "openApp";',
      "  readonly triggersDisconnection = true;",
      "  getApdu() {",
      "    const openAppApduArgs = { cla: 0xe0, ins: 0xd8, p1: 0x00, p2: 0x00 };",
      "    return new ApduBuilder(openAppApduArgs).build();",
      "  }",
      "}",
      "",
    ].join("\n"),
    "src/api/command/utils/GlobalCommandError.ts": [
      "export const GLOBAL_ERRORS = {",
      '  "5515": { message: "Device is locked.", tag: "DeviceLockedError" },',
      '  "6e00": { message: "CLA not supported", tag: "DeviceInternalError" },',
      "};",
      "",
    ].join("\n"),
    "src/api/utils/AppName.ts": [
      'export const LEDGER_OS_NAME = "BOLOS";',
      'const DASHBOARD_NAMES = [LEDGER_OS_NAME, "OLOS"];',
      "export const isDashboardName = (name: string) => DASHBOARD_NAMES.includes(name);",
      "",
    ].join("\n"),
    "src/api/utils/apduLogs.ts": `export const LOG_LITERALS = ${JSON.stringify(Object.values(DMK_LOG_FORMAT))};\n`,
  };
}

export function ethKitFiles(): FileTree {
  return {
    "src/index.ts": 'export * from "@api/index";\n',
    "src/api/index.ts": "export const SIGNER = true;\n",
    "src/internal/app-binder/constants.ts": 'export const APP_NAME = "Ethereum";\n',
    "src/internal/di.ts": [
      "type Dmk = { getLoggerFactory(): (tags: string[]) => unknown };",
      'export const makeLogger = (dmk: Dmk, tag: string) => dmk.getLoggerFactory()(["SignerEth", tag]);',
      "",
    ].join("\n"),
    "src/internal/app-binder/command/utils/ethAppErrors.ts": [
      "export const ETH_APP_ERRORS = {",
      '  "6a80": { message: "Invalid data" },',
      "};",
      "",
    ].join("\n"),
    "src/internal/app-binder/command/SignTransactionCommand.ts": [
      `import { ApduBuilder } from "${DMK}";`,
      "export class SignTransactionCommand {",
      '  readonly name = "signTransaction";',
      "  constructor(private readonly args: { isFirstChunk: boolean }) {}",
      "  getApdu() {",
      "    const { isFirstChunk } = this.args;",
      "    const signArgs = { cla: 0xe0, ins: 0x04, p1: isFirstChunk ? 0x00 : 0x80, p2: 0x00 };",
      "    return new ApduBuilder(signArgs).build();",
      "  }",
      "}",
      "",
    ].join("\n"),
  };
}

export const HW_TRANSPORT_DIR = storeDir(HW_TRANSPORT, "6.0.0");
export const HW_TRANSPORT_ERRORS = `${HW_TRANSPORT_DIR}/lib/errors.js`;

export function fakeHwTransportErrors() {
  return {
    StatusCodes: { OK: 0x9000, LOCKED_DEVICE: 0x5515, CONDITIONS_OF_USE_NOT_SATISFIED: 0x6985 },
    getAltStatusMessage: (code: number) =>
      code === 0x6985 ? "Condition of use not satisfied (denied by the user?)" : undefined,
  };
}

export function makeHwPackage(
  dir: string,
  name: string,
  files: FileTree,
  version = "1.0.0",
): FileTree {
  const base = `${ROOT}/libs/ledgerjs/packages/${dir}`;
  const tree: FileTree = {
    [`${base}/package.json`]: manifestJson({
      name,
      version,
      exports: { ".": { "@ledgerhq/source": "./src/index.ts" } },
    }),
  };
  for (const [path, content] of Object.entries(files)) tree[`${base}/${path}`] = content;
  return tree;
}

export function workspaceYaml(globs: string[], catalog: Record<string, string>): string {
  return [
    "packages:",
    ...globs.map(glob => `  - "${glob}"`),
    "",
    "catalog:",
    ...Object.entries(catalog).map(([name, version]) => `  "${name}": ${version}`),
    "",
    "overrides:",
    '  "ignored": 9.9.9',
    "",
  ].join("\n");
}

export const DEFAULT_CATALOG: Record<string, string> = {
  [DMK]: "1.0.0",
  [ETH_KIT]: "2.0.0",
  [HW_TRANSPORT]: "6.0.0",
};

export function baseWorkspace(): MemoryIoInput & {
  files: FileTree;
  symlinks: Record<string, string>;
} {
  const dmkDir = storeDir(DMK, "1.0.0");
  const ethDir = storeDir(ETH_KIT, "2.0.0");
  const signerDir = `${ROOT}/libs/live-signer-evm`;
  const commonDir = `${ROOT}/libs/live-common`;
  const files: FileTree = {
    [`${ROOT}/pnpm-workspace.yaml`]: workspaceYaml(
      ["apps/*", "libs/*", "libs/ledgerjs/**"],
      DEFAULT_CATALOG,
    ),
    [`${WEB_TOOLS}/package.json`]: manifestJson({
      name: "@ledgerhq/web-tools",
      version: "0.0.0",
      dependencies: { [DMK]: "catalog:", "@ledgerhq/live-common": "workspace:*" },
      devDependencies: { "@ledgerhq/hw-app-eth": "workspace:*" },
    }),
    [`${commonDir}/package.json`]: manifestJson({
      name: "@ledgerhq/live-common",
      version: "1.0.0",
      dependencies: { "@ledgerhq/live-signer-evm": "workspace:^", [HW_TRANSPORT]: "catalog:" },
    }),
    [`${signerDir}/package.json`]: manifestJson({
      name: "@ledgerhq/live-signer-evm",
      version: "1.0.0",
      dependencies: { [ETH_KIT]: "catalog:" },
    }),
    [`${HW_TRANSPORT_DIR}/package.json`]: manifestJson({
      name: HW_TRANSPORT,
      version: "6.0.0",
      exports: { "./errors": { require: "./lib/errors.js" } },
    }),
    ...makeKitPackage({
      dir: dmkDir,
      name: DMK,
      version: "1.0.0",
      layout: "src",
      files: dmkFiles(),
    }),
    ...makeKitPackage({
      dir: ethDir,
      name: ETH_KIT,
      version: "2.0.0",
      layout: "internal",
      files: ethKitFiles(),
      manifest: { peerDependencies: { [DMK]: "^1.0.0" } },
    }),
    ...makeHwPackage("hw-app-eth", "@ledgerhq/hw-app-eth", {
      "src/index.ts": [
        "type Transport = { send(cla: number, ins: number, p1: number, p2: number): Promise<number[]> };",
        "export default class Eth {",
        "  constructor(private readonly transport: Transport) {}",
        "  getAppConfiguration() {",
        "    return this.transport.send(0xe0, 0x06, 0x00, 0x00);",
        "  }",
        "}",
        "",
      ].join("\n"),
    }),
    [`${ROOT}/libs/ledger-live-common/src/hw/quitApp.ts`]: [
      "type Transport = { send(cla: number, ins: number, p1: number, p2: number): Promise<void> };",
      "export default async (transport: Transport) => {",
      "  await transport.send(0xb0, 0xa7, 0x00, 0x00);",
      "};",
      "",
    ].join("\n"),
  };
  const symlinks: Record<string, string> = {
    [`${WEB_TOOLS}/node_modules/${DMK}`]: dmkDir,
    [`${WEB_TOOLS}/node_modules/@ledgerhq/live-common`]: commonDir,
    [`${WEB_TOOLS}/node_modules/@ledgerhq/hw-app-eth`]: `${ROOT}/libs/ledgerjs/packages/hw-app-eth`,
    [`${commonDir}/node_modules/@ledgerhq/live-signer-evm`]: signerDir,
    [`${commonDir}/node_modules/${HW_TRANSPORT}`]: HW_TRANSPORT_DIR,
    [`${signerDir}/node_modules/${ETH_KIT}`]: ethDir,
    [`${ethDir}/node_modules/${DMK}`]: dmkDir,
  };
  return {
    files,
    symlinks,
    modules: { [HW_TRANSPORT_ERRORS]: fakeHwTransportErrors() },
    dirs: [
      `${ROOT}/libs/ledger-live-common/src/deviceSDK/commands`,
      `${ROOT}/libs/device-core/src`,
    ],
  };
}
