import ts from "typescript";
import { createAnalysisProgram, createKitResolver } from "./analysis.mts";
import {
  extractLegacy,
  humanise,
  labelOf,
  loadLegacyOrigins,
  readGenericStatuses,
} from "./extractLegacy.mts";
import { fakeHwTransportErrors, makeSourceMap, manifestJson } from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import type { MemoryIoInput } from "./fixtures/memoryIo.mts";
import { HW_APP_DEVICE_APPS, LEGACY_OS_SOURCES } from "./legacyApps.mts";
import type {
  DeviceApps,
  InstalledLegacyOrigin,
  InstalledPackage,
  LegacyOrigin,
} from "./types.mts";

const ROOT = "/repo";
const PACKAGES = `${ROOT}/libs/ledgerjs/packages`;

type Sources = Record<string, string>;

function origin(
  name: string,
  sources: Sources,
  apps: DeviceApps | undefined = ["App"],
  packageName?: string,
): LegacyOrigin {
  const dir = `${PACKAGES}/${name}`;
  return {
    origin: name,
    dir,
    apps,
    hwPackage: true,
    packageName,
    files: new Map(Object.entries(sources).map(([path, content]) => [`${dir}/${path}`, content])),
  };
}

function extract(
  origins: LegacyOrigin[],
  io = createMemoryIo(),
  installedHwOrigins: InstalledLegacyOrigin[] = [],
) {
  return extractLegacy({ io, root: ROOT, origins, installedHwOrigins });
}

function installedOrigin(
  name: string,
  sources: Sources,
  apps: DeviceApps | undefined,
): InstalledLegacyOrigin {
  const root = `/@ledgerhq/${name}`;
  const files = new Map(
    Object.entries(sources).map(([path, content]) => [`${root}/${path}`, content]),
  );
  return {
    origin: name,
    dir: root,
    version: "1.1.0",
    packageName: `@ledgerhq/${name}`,
    apps,
    hwPackage: true,
    files,
    installed: {
      name: `@ledgerhq/${name}`,
      version: "1.1.0",
      root,
      files,
      mapCount: 1,
      emptyMaps: 0,
      missingContent: [],
    },
  };
}

function sendsOf(sources: Sources) {
  const extraction = extract([origin("hw-app-test", sources)]);
  return extraction.sends.map(send => ({ label: send.label, pairs: send.pairs, line: send.line }));
}

const TRANSPORT =
  "type Transport = { send(...args: unknown[]): Promise<number[]>; sendApdu(request: unknown): Promise<void> };\n";

describe("humanise", () => {
  it.each([
    ["SW_CANCEL", "Cancel"],
    ["USER_REFUSED", "User refused"],
    ["SwCondition_NOT_met", "Sw condition not met"],
    ["invalidData", "Invalid data"],
  ])("should turn %s into %s", (name, expected) => {
    expect(humanise(name)).toBe(expected);
  });
});

describe("loadLegacyOrigins", () => {
  it("should load every hw-* directory, map known ones and report stale mappings and missing OS sources", () => {
    const io = createMemoryIo({
      files: {
        [`${PACKAGES}/hw-app-eth/package.json`]: manifestJson({
          name: "@ledgerhq/hw-app-eth",
          version: "7.0.0",
        }),
        [`${PACKAGES}/hw-app-eth/src/Eth.ts`]: "export {};",
        [`${PACKAGES}/hw-app-eth/src/Eth.test.ts`]: "test",
        [`${PACKAGES}/hw-app-new/src/New.ts`]: "export {};",
        [`${PACKAGES}/devices/package.json`]: manifestJson({
          name: "@ledgerhq/devices",
          version: "1.0.0",
        }),
        [`${PACKAGES}/hw-file.md`]: "not a directory",
        [`${ROOT}/${LEGACY_OS_SOURCES[0]}/quitApp.ts`]: "export {};",
      },
    });
    const { origins, installedHwOrigins, staleMappings } = loadLegacyOrigins(io, ROOT, new Map());
    expect(
      origins.map(entry => [
        entry.origin,
        entry.apps,
        entry.version,
        entry.packageName,
        entry.hwPackage,
      ]),
    ).toEqual([
      ["hw-app-eth", ["Ethereum"], "7.0.0", "@ledgerhq/hw-app-eth", true],
      ["hw-app-new", undefined, undefined, undefined, true],
      [LEGACY_OS_SOURCES[0], "os", undefined, undefined, false],
    ]);
    expect([...origins[0].files.keys()]).toEqual([`${PACKAGES}/hw-app-eth/src/Eth.ts`]);
    expect(installedHwOrigins).toEqual([]);
    expect(staleMappings).toEqual([
      ...Object.keys(HW_APP_DEVICE_APPS).filter(name => name !== "hw-app-eth"),
      ...LEGACY_OS_SOURCES.slice(1),
    ]);
  });

  it("should read installed hw-* packages that are not checked out from their highest version", () => {
    const store = `${ROOT}/node_modules/.pnpm`;
    const installed = (name: string, version: string, extra: Record<string, unknown> = {}) => {
      const dir = `${store}/${name.replace("/", "+")}@${version}/node_modules/${name}`;
      const manifest = { name, version, main: "lib/index.js", ...extra };
      const pkg: InstalledPackage = { name, version, dir, workspace: false, manifest };
      return { pkg, dir };
    };
    const syncOld = installed("@ledgerhq/hw-ledger-key-ring-protocol", "1.0.0");
    const syncNew = installed("@ledgerhq/hw-ledger-key-ring-protocol", "1.1.0");
    const transport = installed("@ledgerhq/hw-transport", "6.37.0");
    const ethCopy = installed("@ledgerhq/hw-app-eth", "6.0.0");
    const devices = installed("@ledgerhq/devices", "8.0.0");
    const io = createMemoryIo({
      files: {
        [`${PACKAGES}/hw-app-eth/package.json`]: manifestJson({
          name: "@ledgerhq/hw-app-eth",
          version: "7.0.0",
        }),
        [`${syncNew.dir}/lib/ApduDevice.js.map`]: makeSourceMap(
          ["../src/ApduDevice.ts"],
          ["export const TRUSTCHAIN_APP_NAME = 'Ledger Sync';"],
        ),
        [`${syncOld.dir}/lib/Old.js.map`]: makeSourceMap(["../src/Old.ts"], ["export {};"]),
        [`${transport.dir}/lib/Transport.js.map`]: makeSourceMap(
          ["../src/Transport.ts"],
          ["export default class Transport {}"],
        ),
      },
    });
    const index = new Map<string, InstalledPackage[]>([
      ["@ledgerhq/hw-transport", [transport.pkg]],
      ["@ledgerhq/hw-ledger-key-ring-protocol", [syncNew.pkg, syncOld.pkg]],
      ["@ledgerhq/hw-app-eth", [ethCopy.pkg]],
      ["@ledgerhq/devices", [devices.pkg]],
    ]);
    const { installedHwOrigins, staleMappings } = loadLegacyOrigins(io, ROOT, index);
    expect(
      installedHwOrigins.map(entry => [
        entry.origin,
        entry.apps,
        entry.version,
        entry.packageName,
        entry.dir,
        [...entry.files.keys()],
        entry.installed.name,
      ]),
    ).toEqual([
      [
        "hw-ledger-key-ring-protocol",
        ["Ledger Sync"],
        "1.1.0",
        "@ledgerhq/hw-ledger-key-ring-protocol",
        "/@ledgerhq/hw-ledger-key-ring-protocol",
        ["/@ledgerhq/hw-ledger-key-ring-protocol/src/ApduDevice.ts"],
        "@ledgerhq/hw-ledger-key-ring-protocol",
      ],
      [
        "hw-transport",
        undefined,
        "6.37.0",
        "@ledgerhq/hw-transport",
        "/@ledgerhq/hw-transport",
        ["/@ledgerhq/hw-transport/src/Transport.ts"],
        "@ledgerhq/hw-transport",
      ],
    ]);
    expect(staleMappings).not.toContain("hw-ledger-key-ring-protocol");
  });
});

describe("extractLegacy installed hw packages", () => {
  const deviceSource = [
    "type Transport = { send(...args: number[]): Promise<number[]> };",
    "export class Device {",
    "  constructor(private readonly transport: Transport) {}",
    "  initFlow() { return this.transport.send(0xe0, 0x06, 0x00, 0x00); }",
    "}",
  ].join("\n");
  const extraction = extract([], createMemoryIo(), [
    installedOrigin("hw-ledger-key-ring-protocol", { "src/Device.ts": deviceSource }, [
      "Ledger Sync",
    ]),
    installedOrigin("hw-transport", { "src/Transport.ts": "export class Transport {}" }, undefined),
    installedOrigin("hw-unmapped", { "src/Device.ts": deviceSource }, undefined),
    installedOrigin("hw-silent", { "src/Silent.ts": "export {};" }, ["Silent"]),
  ]);

  it("should extract installed packages through their own sources and name files by package", () => {
    expect(extraction.sends).toEqual([
      expect.objectContaining({
        origin: "hw-ledger-key-ring-protocol",
        file: "@ledgerhq/hw-ledger-key-ring-protocol/src/Device.ts",
        label: "initFlow",
        pairs: [{ cla: 0xe0, ins: 0x06, p1: [0], p2: [0] }],
      }),
      expect.objectContaining({ origin: "hw-unmapped", label: "initFlow" }),
    ]);
  });

  it("should keep mapped or sending packages and drop unmapped packages that send nothing", () => {
    expect(extraction.extraOrigins.map(entry => entry.origin)).toEqual([
      "hw-ledger-key-ring-protocol",
      "hw-unmapped",
      "hw-silent",
    ]);
    expect(extraction.siteCounts["hw-transport"]).toBeUndefined();
    expect(extraction.siteCounts["hw-silent"]).toEqual({ sites: 0, resolved: 0 });
  });
});

describe("extractLegacy send sites", () => {
  it("should resolve literal, named constant, enum and const-object sites", () => {
    const source = [
      TRANSPORT,
      "const CLA = 0xe0;",
      "enum INS { GET = 0x02, SIGN = 0x04 }",
      "const P = { FIRST: 0x00, MORE: 0x80 } as const;",
      "export class App {",
      "  constructor(private readonly transport: Transport) {}",
      "  getAddress(display: boolean) { return this.transport.send(0xe0, 0x02, display ? 0x01 : 0x00, 0x00, new Uint8Array()); }",
      "  sign(first: boolean) { return this.transport.send(CLA, INS.SIGN, first ? P.FIRST : P.MORE, 0x00); }",
      "}",
    ].join("\n");
    expect(sendsOf({ "src/App.ts": source })).toEqual([
      { label: "getAddress", pairs: [{ cla: 0xe0, ins: 0x02, p1: [0, 1], p2: [0] }], line: 8 },
      { label: "sign", pairs: [{ cla: 0xe0, ins: 0x04, p1: [0, 0x80], p2: [0] }], line: 9 },
    ]);
  });

  it("should spread constant APDU arrays, including nested spreads", () => {
    const source = [
      TRANSPORT,
      "const GET_VERSION_APDU = [0xe0, 0x01, 0x00, 0x00, undefined];",
      "const BACKUP = [0xe0, 0x6b, 0x00, 0x00] as const;",
      "declare const dynamic: number[];",
      "export async function getVersion(transport: Transport) { return transport.send(...GET_VERSION_APDU); }",
      "export async function backup(transport: Transport) { const apdu = [...BACKUP, new Uint8Array()]; return transport.send(...apdu, [0x9000]); }",
      "export async function opaque(transport: Transport) { return transport.send(...dynamic); }",
    ].join("\n");
    const extraction = extract([origin("hw-app-test", { "src/core.ts": source })]);
    expect(extraction.sends.map(send => [send.label, send.pairs])).toEqual([
      ["getVersion", [{ cla: 0xe0, ins: 0x01, p1: [0], p2: [0] }]],
      ["backup", [{ cla: 0xe0, ins: 0x6b, p1: [0], p2: [0] }]],
    ]);
    expect(extraction.findings).toEqual([
      expect.objectContaining({
        code: "unresolved-site",
        message: "opaque: CLA/INS could not be resolved",
      }),
    ]);
    expect(extraction.siteCounts["hw-app-test"]).toEqual({ sites: 3, resolved: 2 });
  });

  it("should read sendApdu with a Uint8Array and its triggersDisconnection flag", () => {
    const source = [
      TRANSPORT,
      "const CLA = 0xe0;",
      "declare const dmk: { sendApdu(request: unknown): Promise<void> };",
      "declare const request: unknown;",
      "export class Exchange {",
      "  declare rate: number;",
      "  signCoin() { return dmk.sendApdu({ apdu: new Uint8Array([CLA, 0x0a, this.rate, 0x00, 0]), triggersDisconnection: true }); }",
      "  plain() { return dmk.sendApdu({ apdu: [CLA, 0x0b, 0x00, 0x00] }); }",
      "  emptyBuffer() { return dmk.sendApdu({ apdu: new Uint8Array() }); }",
      "  noApdu() { return dmk.sendApdu({ sessionId: 1 }); }",
      "  notALiteral() { return dmk.sendApdu(request); }",
      "  nothing() { return dmk.sendApdu(); }",
      "}",
    ].join("\n");
    const extraction = extract([origin("hw-app-exchange", { "src/Exchange.ts": source })]);
    expect(
      extraction.sends.map(send => [send.label, send.pairs, send.triggersDisconnection]),
    ).toEqual([
      ["signCoin", [{ cla: 0xe0, ins: 0x0a, p2: [0] }], true],
      ["plain", [{ cla: 0xe0, ins: 0x0b, p1: [0], p2: [0] }], false],
    ]);
    expect(extraction.findings.map(finding => finding.message)).toEqual([
      "emptyBuffer: CLA/INS could not be resolved",
      "noApdu: CLA/INS could not be resolved",
    ]);
  });

  it("should ignore receivers without transport, short calls and plain function calls", () => {
    const source = [
      TRANSPORT,
      "declare const device: { send(...args: number[]): void };",
      "declare function send(...args: number[]): void;",
      "export function f(transport: Transport) {",
      "  device.send(0xe0, 0x01, 0x00, 0x00);",
      "  transport.send(0xe0, 0x01);",
      "  send(0xe0, 0x01, 0x00, 0x00);",
      "}",
    ].join("\n");
    const extraction = extract([origin("hw-app-test", { "src/a.ts": source })]);
    expect(extraction.sends).toEqual([]);
    expect(extraction.siteCounts["hw-app-test"]).toEqual({ sites: 0, resolved: 0 });
  });

  it("should expand parameter-driven sites once per call site with the caller's label", () => {
    const source = [
      TRANSPORT,
      "const LEDGER_CLA = 0x5b;",
      "enum INS { GET_VERSION = 0x03, SIGN_TX = 0x06 }",
      "export default class Aptos {",
      "  constructor(private readonly transport: Transport) {}",
      "  getVersion() { return this.sendToDevice(INS.GET_VERSION, 0x00); }",
      "  signTransaction() { return this.sendToDevice(INS.SIGN_TX, 0x80); }",
      "  private sendToDevice(instruction: number, p1: number) {",
      "    return this.transport.send(LEDGER_CLA, instruction, p1, 0x00);",
      "  }",
      "}",
    ].join("\n");
    expect(sendsOf({ "src/Aptos.ts": source })).toEqual([
      { label: "getVersion", pairs: [{ cla: 0x5b, ins: 0x03, p1: [0], p2: [0] }], line: 7 },
      { label: "signTransaction", pairs: [{ cla: 0x5b, ins: 0x06, p1: [0x80], p2: [0] }], line: 8 },
    ]);
  });

  it("should bind destructured parameters and follow nested helpers", () => {
    const source = [
      TRANSPORT,
      "const CLA = 0xe0;",
      "export class Canton {",
      "  constructor(private readonly transport: Transport) {}",
      "  sign() { return this.signChunks(0x06); }",
      "  signChunks(ins: number) { return this.sendChunkedData({ ins, p1: 0x01 }); }",
      "  sendChunkedData({ ins, p1 }: { ins: number; p1: number }) { return this.transport.send(CLA, ins, p1, 0x00); }",
      "}",
    ].join("\n");
    expect(sendsOf({ "src/Canton.ts": source })).toEqual([
      { label: "sign", pairs: [{ cla: 0xe0, ins: 0x06, p1: [1], p2: [0] }], line: 6 },
    ]);
  });

  it("should report a parameter-driven site without callers and stop expanding after three levels", () => {
    const source = [
      TRANSPORT,
      "export function lonely(transport: Transport, ins: number) { return transport.send(0xe0, ins, 0x00, 0x00); }",
      "function level3(transport: Transport, ins: number) { return transport.send(0xe0, ins, 0x00, 0x00); }",
      "function level2(transport: Transport, ins: number) { return level3(transport, ins); }",
      "function level1(transport: Transport, ins: number) { return level2(transport, ins); }",
      "export function level0(transport: Transport, ins: number) { return level1(transport, ins); }",
      "export function top(transport: Transport) { return level0(transport, 0x07); }",
    ].join("\n");
    const extraction = extract([origin("hw-app-test", { "src/deep.ts": source })]);
    expect(extraction.sends).toEqual([]);
    expect(extraction.findings.map(finding => finding.message)).toEqual([
      "lonely: CLA/INS could not be resolved (no call site of lonely binds them)",
      "level0: CLA/INS could not be resolved (no call site of level0 binds them)",
    ]);
  });

  it("should unite a let and its reassignments", () => {
    const source = [
      TRANSPORT,
      "export class Tezos {",
      "  constructor(private readonly transport: Transport) {}",
      "  getAddress(options: { verify?: boolean; ins?: number }) {",
      "    let ins = options.ins;",
      "    if (!ins) { ins = options.verify ? 0x03 : 0x02; }",
      "    return this.transport.send(0x80, ins, 0x00, 0x00);",
      "  }",
      "}",
    ].join("\n");
    expect(sendsOf({ "src/Tezos.ts": source })[0].pairs).toEqual([
      { cla: 0x80, ins: 0x02, p1: [0], p2: [0] },
      { cla: 0x80, ins: 0x03, p1: [0], p2: [0] },
    ]);
  });

  it("should fall back to the header literals of the enclosing function for loop elements", () => {
    const source = [
      TRANSPORT,
      "type Apdu = { cla: number; ins: number; p1: number; p2: number };",
      "declare const queued: Apdu[];",
      "export class Xrp {",
      "  constructor(private readonly transport: Transport) {}",
      "  async sign(isFirst: boolean) {",
      "    const apdus: Apdu[] = [];",
      "    apdus.push({ cla: 0xe0, ins: 0x04, p1: isFirst ? 0x00 : 0x01, p2: 0x40 });",
      "    for (const apdu of apdus) { await this.transport.send(apdu.cla, apdu.ins, apdu.p1, apdu.p2); }",
      "  }",
      "  async flushNoLiteral() { for (const apdu of queued) { await this.transport.send(apdu.cla, apdu.ins, 0, 0); } }",
      "  async notAVariable() { await this.transport.send(this.queuedCla(), 0x01, 0, 0); }",
      "  queuedCla(): number { return queued.length > 0 ? queued[0].cla : NaN; }",
      "}",
    ].join("\n");
    const topLevel = [
      TRANSPORT,
      "declare const queued: { cla: number; ins: number }[];",
      "declare const transport: Transport;",
      "for (const apdu of queued) { transport.send(apdu.cla, apdu.ins, 0, 0); }",
      "export const header = { cla: 0xe0, ins: 0x0c };",
    ].join("\n");
    const extraction = extract([
      origin("hw-app-test", { "src/Xrp.ts": source, "src/topLevel.ts": topLevel }),
    ]);
    expect(extraction.sends.map(send => [send.label, send.pairs])).toEqual([
      ["sign", [{ cla: 0xe0, ins: 0x04, p1: [0, 1], p2: [0x40] }]],
      ["topLevel", [{ cla: 0xe0, ins: 0x0c }]],
    ]);
    expect(extraction.findings.map(finding => finding.message)).toEqual([
      "flushNoLiteral: CLA/INS could not be resolved",
      "notAVariable: CLA/INS could not be resolved",
    ]);
  });

  it("should label sites by method, function, variable, property, class field or file name", () => {
    const source = [
      TRANSPORT,
      "declare const transport: Transport;",
      "export function declared() { return transport.send(0xe0, 0x01, 0, 0); }",
      "export const assigned = async () => transport.send(0xe0, 0x02, 0, 0);",
      "export const holder = { property: function () { return transport.send(0xe0, 0x03, 0, 0); } };",
      "export class K {",
      "  field = () => transport.send(0xe0, 0x04, 0, 0);",
      "  #hidden() { return transport.send(0xe0, 0x05, 0, 0); }",
      "  #arrow = () => transport.send(0xe0, 0x07, 0, 0);",
      "  constructor() { transport.send(0xe0, 0x06, 0, 0).then(() => undefined); }",
      "}",
    ].join("\n");
    const defaultExport = `${TRANSPORT}export default async (transport: Transport) => transport.send(0xe0, 0x08, 0, 0);`;
    expect(
      sendsOf({ "src/labels.ts": source, "src/loadPKI.ts": defaultExport }).map(send => send.label),
    ).toEqual([
      "declared",
      "assigned",
      "property",
      "field",
      "hidden",
      "arrow",
      "labels",
      "loadPKI",
    ]);
  });

  it("should mask values above one byte and report them", () => {
    const source = `${TRANSPORT}export const command = (transport: Transport) => transport.send(0xe0, 0x6dd, 0x00, 0x00);`;
    const extraction = extract([origin("hw-app-test", { "src/uninstall.ts": source })]);
    expect(extraction.sends[0].pairs).toEqual([{ cla: 0xe0, ins: 0xdd, p1: [0], p2: [0] }]);
    expect(extraction.findings).toEqual([
      expect.objectContaining({
        code: "masked-value",
        file: "libs/ledgerjs/packages/hw-app-test/src/uninstall.ts",
        message: "command: 0x6dd does not fit in one byte and is sent as 0xdd",
      }),
    ]);
  });
});

describe("extractLegacy status-word constants", () => {
  it("should humanise module-scope constants, enum members and const-object properties in the status ranges", () => {
    const source = [
      "const SW_CANCEL = 0x6986;",
      "const SW_DUPLICATE = 0x6986;",
      "const TIMEOUT = 30000;",
      "const MAX_CHUNK = 0x4000;",
      "let SW_MUTABLE = 0x6a80;",
      "declare const external: number;",
      "declare const dynamicKey: string;",
      "const SW_EXTERNAL = external;",
      "const MIXED = { USER_REFUSED: 0x6a84, OK: 0x9000, [`LOCKED`]: 0x5515, HIGH: 0x9001, [dynamicKey]: 0x6a81, shorthand };",
      'enum ReturnCode { WRONG_LENGTH = 0x6700, TEXT = "text", LOW = 0x4fff, TOP = 0x9fff }',
    ].join("\n");
    const extraction = extract([origin("hw-app-test", { "src/codes.ts": source })]);
    expect(extraction.statusMessages).toEqual({
      "hw-app-test": {
        "6986": "Cancel",
        "6a84": "User refused",
        "5515": "Locked",
        "9001": "High",
        "6700": "Wrong length",
        "9fff": "Top",
      },
    });
  });

  it("should omit origins without status constants", () => {
    expect(
      extract([origin("hw-app-test", { "src/a.ts": "export const A = 1;" })]).statusMessages,
    ).toEqual({});
  });
});

describe("extractLegacy inheritance", () => {
  const eth = origin(
    "hw-app-eth",
    {
      "src/Eth.ts": `${TRANSPORT}export default class Eth { constructor(protected transport: Transport) {} getConfig() { return this.transport.send(0xe0, 0x06, 0, 0); } }`,
    },
    ["Ethereum"],
    "@ledgerhq/hw-app-eth",
  );

  it("should record inheritance from another legacy origin once", () => {
    const celo = origin(
      "hw-app-celo",
      {
        "src/Celo.ts": [
          'import Eth from "@ledgerhq/hw-app-eth";',
          'import Local from "./Local";',
          "export default class Celo extends Eth {}",
          "export class CeloToo extends Eth {}",
          "export class FromLocal extends Local {}",
          "export class FromGlobal extends Error {}",
          "export class Plain {}",
          "export class Implementer implements Iterable<number> { [Symbol.iterator]() { return [][Symbol.iterator](); } }",
        ].join("\n"),
        "src/Local.ts": "export default class Local {}",
      },
      ["Celo"],
    );
    const io = createMemoryIo({
      files: {
        [`${eth.dir}/package.json`]: manifestJson({
          name: "@ledgerhq/hw-app-eth",
          version: "1.0.0",
          exports: { ".": { "@ledgerhq/source": "./src/Eth.ts" } },
        }),
        [`${eth.dir}/src/Eth.ts`]: eth.files.get(`${eth.dir}/src/Eth.ts`) as string,
      },
      symlinks: { [`${celo.dir}/node_modules/@ledgerhq/hw-app-eth`]: eth.dir },
    });
    expect(extract([eth, celo], io).inherits).toEqual([
      { origin: "hw-app-celo", from: "hw-app-eth" },
    ]);
  });

  describe("from npm base classes", () => {
    const SUI_BASE = "/repo/node_modules/.pnpm/sui/node_modules/@mysten/ledgerjs-hw-app-sui";
    const EMPTY_BASE = "/repo/node_modules/.pnpm/empty/node_modules/@mysten/empty";
    const SILENT_BASE = "/repo/node_modules/.pnpm/silent/node_modules/@mysten/silent";
    const sui = origin(
      "hw-app-sui",
      {
        "src/Sui.ts": [
          'import SuiUpstream from "@mysten/ledgerjs-hw-app-sui";',
          'import Empty from "@mysten/empty";',
          'import Silent from "@mysten/silent";',
          'import Missing from "@mysten/missing";',
          "export default class Sui extends SuiUpstream {}",
          "export class SuiAgain extends SuiUpstream {}",
          "export class E extends Empty {}",
          "export class S extends Silent {}",
          "export class M extends Missing {}",
        ].join("\n"),
      },
      ["Sui"],
    );
    const suiSource = [
      "type Transport = { send(...args: number[]): Promise<number[]> };",
      "export default class Sui {",
      "  constructor(private readonly transport: Transport) {}",
      "  getVersion() { return this.#sendChunks(0x00, 0x00); }",
      "  async #sendChunks(cla: number, ins: number) { return this.transport.send(cla, ins, 0x00, 0x00); }",
      "}",
    ].join("\n");
    const io = createMemoryIo({
      files: {
        [`${SUI_BASE}/package.json`]: manifestJson({
          name: "@mysten/ledgerjs-hw-app-sui",
          version: "0.9.1",
          main: "./dist/Sui.mjs",
        }),
        [`${SUI_BASE}/dist/Sui.mjs.map`]: makeSourceMap(["../src/Sui.ts"], [suiSource]),
        [`${EMPTY_BASE}/package.json`]: manifestJson({ name: "@mysten/empty", version: "1.0.0" }),
        [`${SILENT_BASE}/package.json`]: manifestJson({ name: "@mysten/silent", version: "1.0.0" }),
        [`${SILENT_BASE}/src/index.ts`]: "export default class Silent {}",
      },
      symlinks: {
        [`${sui.dir}/node_modules/@mysten/ledgerjs-hw-app-sui`]: SUI_BASE,
        [`${sui.dir}/node_modules/@mysten/empty`]: EMPTY_BASE,
        [`${sui.dir}/node_modules/@mysten/silent`]: SILENT_BASE,
      },
    });
    const extraction = extract([sui], io);

    it("should extract the npm base as its own origin with the subclass apps", () => {
      expect(
        extraction.extraOrigins.map(entry => [entry.origin, entry.apps, entry.version]),
      ).toEqual([["npm:@mysten/ledgerjs-hw-app-sui", ["Sui"], "0.9.1"]]);
      expect(extraction.sends).toEqual([
        expect.objectContaining({
          origin: "npm:@mysten/ledgerjs-hw-app-sui",
          file: "@mysten/ledgerjs-hw-app-sui/src/Sui.ts",
          label: "getVersion",
          pairs: [{ cla: 0x00, ins: 0x00, p1: [0], p2: [0] }],
        }),
      ]);
      expect(extraction.inherits).toEqual([
        { origin: "hw-app-sui", from: "npm:@mysten/ledgerjs-hw-app-sui" },
      ]);
      expect(extraction.siteCounts["npm:@mysten/ledgerjs-hw-app-sui"]).toEqual({
        sites: 1,
        resolved: 1,
      });
    });

    it("should warn when a base cannot be resolved or ships no sources and ignore bases without sends", () => {
      expect(extraction.findings.map(finding => [finding.code, finding.message])).toEqual([
        [
          "npm-base-unavailable",
          "@mysten/empty has no readable TypeScript sources, so the APDUs it sends are not named",
        ],
        [
          "npm-base-unavailable",
          "@mysten/missing has no readable TypeScript sources, so the APDUs it sends are not named",
        ],
      ]);
      expect(extraction.siteCounts["npm:@mysten/silent"]).toBeUndefined();
    });
  });
});

describe("labelOf", () => {
  it("should fall back to the file name for top-level code", () => {
    const files = new Map([["/x/src/topLevel.tsx", "export const value = 1;"]]);
    const analysis = createAnalysisProgram(files, createKitResolver([]));
    const statement = analysis.sourceFile("/x/src/topLevel.tsx").statements[0];
    expect(labelOf(statement)).toBe("topLevel");
    expect(ts.isVariableStatement(statement)).toBe(true);
  });
});

describe("readGenericStatuses", () => {
  const DIR = "/store/hw-transport";
  const installed = (
    version: string,
    dir = DIR,
    exportsField: unknown = { "./errors": { require: "./lib/errors.js" } },
  ): InstalledPackage => ({
    name: "@ledgerhq/hw-transport",
    version,
    dir,
    workspace: false,
    manifest: { name: "@ledgerhq/hw-transport", version, exports: exportsField },
  });
  const io = (modules: MemoryIoInput["modules"]) => createMemoryIo({ modules });

  it("should label every status code with the alternative message or the humanised name", () => {
    const index = new Map([["@ledgerhq/hw-transport", [installed("6.37.0")]]]);
    expect(
      readGenericStatuses(
        io({ [`${DIR}/lib/errors.js`]: fakeHwTransportErrors() }),
        index,
        "6.37.0",
      ),
    ).toEqual({
      "9000": "Ok",
      "5515": "Locked device",
      "6985": "Condition of use not satisfied (denied by the user?)",
    });
  });

  it("should prefer the catalog version, fall back to the last install and keep the first name of a code", () => {
    const index = new Map([
      ["@ledgerhq/hw-transport", [installed("6.36.0", "/old"), installed("6.37.0", "/new")]],
    ]);
    const modules = {
      "/old/lib/errors.js": { StatusCodes: { OLD: 0x6985 }, getAltStatusMessage: () => null },
      "/new/lib/errors.js": {
        StatusCodes: { NEW: 0x6985, ALIAS: 0x6985 },
        getAltStatusMessage: () => undefined,
      },
    };
    expect(readGenericStatuses(io(modules), index, "6.36.0")).toEqual({ "6985": "Old" });
    expect(readGenericStatuses(io(modules), index, undefined)).toEqual({ "6985": "New" });
  });

  it("should return undefined when hw-transport, its errors entry or its exports are unusable", () => {
    expect(readGenericStatuses(io({}), new Map(), "6.37.0")).toBeUndefined();
    const withoutErrors = new Map([
      ["@ledgerhq/hw-transport", [installed("6.37.0", DIR, { ".": "./lib/index.js" })]],
    ]);
    expect(readGenericStatuses(io({}), withoutErrors, "6.37.0")).toBeUndefined();
    const withoutExports = new Map([["@ledgerhq/hw-transport", [installed("6.37.0", DIR, null)]]]);
    expect(readGenericStatuses(io({}), withoutExports, "6.37.0")).toBeUndefined();
    const index = new Map([["@ledgerhq/hw-transport", [installed("6.37.0")]]]);
    expect(
      readGenericStatuses(io({ [`${DIR}/lib/errors.js`]: { StatusCodes: {} } }), index, "6.37.0"),
    ).toBeUndefined();
    expect(
      readGenericStatuses(io({ [`${DIR}/lib/errors.js`]: undefined }), index, "6.37.0"),
    ).toBeUndefined();
    expect(readGenericStatuses(io({}), index, "6.37.0")).toBeUndefined();
  });
});
