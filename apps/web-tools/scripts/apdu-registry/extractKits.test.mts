import { createAnalysisProgram, createEvaluator, createKitResolver } from "./analysis.mts";
import { DMK_LOG_FORMAT } from "./dmkLogFormat.mts";
import { DMK_PACKAGE, extractKits, shipsCommands } from "./extractKits.mts";
import { dmkFiles, makeKitPackage } from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import { loadPackageSources } from "./packageSources.mts";
import type { VirtualPackage } from "./types.mts";

const SOLANA = "@ledgerhq/device-signer-kit-solana";
const TRON = "@ledgerhq/device-signer-kit-tron";
const TRUSTED = "@ledgerhq/device-trusted-app-kit-sync";

function kit(name: string, files: Record<string, string>): VirtualPackage {
  return {
    name,
    version: "1.0.0",
    root: `/${name}`,
    files: new Map(Object.entries(files).map(([path, content]) => [`/${name}/${path}`, content])),
    entry: `/${name}/src/index.ts`,
    mapCount: 1,
    emptyMaps: 0,
    missingContent: [],
  };
}

function run(packages: VirtualPackage[]) {
  const files = new Map(packages.flatMap(pkg => [...pkg.files]));
  const program = createAnalysisProgram(files, createKitResolver(packages));
  return extractKits({
    program,
    evaluator: createEvaluator(program),
    packages,
    logFormat: DMK_LOG_FORMAT,
  });
}

const dmk = () => kit(DMK_PACKAGE, dmkFiles());

const COMMANDS = [
  `import { ApduBuilder } from "${DMK_PACKAGE}";`,
  "const SPREAD_HEADER = { cla: 0xe0, ins: 0x07 };",
  "const header = (p1: number) => ({ cla: 0xe0, ins: 0x08, p1, p2: 0x00 });",
  "declare const dynamicName: string;",
  "export abstract class Base { abstract readonly name: string; abstract getApdu(): unknown; }",
  'export class NoApdu { readonly name = "noApdu"; }',
  "export class DynamicName { readonly name = dynamicName; getApdu() { return { cla: 0xe0, ins: 0x01 }; } }",
  'export class MethodName { name() { return "x"; } getApdu() { return { cla: 0xe0, ins: 0x01 }; } }',
  "export class Literal {",
  '  readonly name = "literal";',
  "  readonly triggersDisconnection = true;",
  "  getApdu(first: boolean) { return { cla: 0xe0, ins: 0x02, p1: first ? 0x00 : 0x80, p2: this.args.p2 }; }",
  "  declare args: { p2: number };",
  "}",
  "export class FromIdentifier {",
  '  readonly name = "fromIdentifier";',
  "  readonly triggersDisconnection = false;",
  "  getApdu() { const args = { cla: 0xe0, ins: 0x03, p1: 0x00, p2: 0x00 }; return new ApduBuilder(args); }",
  "}",
  "export class FromSpread {",
  '  readonly name = "fromSpread";',
  "  triggersDisconnection() { return true; }",
  "  getApdu() { return new ApduBuilder({ ...SPREAD_HEADER, p1: 0x01, p2: 0x02 }); }",
  "}",
  "export class FromFactory {",
  '  readonly name = "fromFactory";',
  "  getApdu(confirm: boolean) { return new ApduBuilder(header(confirm ? 0x01 : 0x00)); }",
  "}",
  "export class Masked {",
  '  readonly name = "masked";',
  "  getApdu() { return { cla: 0xe0, ins: 0x6dd }; }",
  "}",
  "export class Stub {",
  '  readonly name = "stub";',
  "  getApdu() { return undefined; }",
  "}",
  "export class UnresolvedBuilder {",
  '  readonly name = "unresolvedBuilder";',
  "  declare args: unknown;",
  "  getApdu() { new ApduBuilder(); new ApduBuilder; return new ApduBuilder(this.args); }",
  "}",
  "export class HeaderlessBuilder {",
  '  readonly name = "headerlessBuilder";',
  "  getApdu() { return new ApduBuilder({ p1: 0x00 }); }",
  "}",
  "",
].join("\n");

describe("extractKits commands", () => {
  const extraction = run([
    dmk(),
    kit(SOLANA, { "src/internal/commands/AnyFileName.ts": COMMANDS }),
  ]);
  const command = (name: string) => extraction.commands.find(entry => entry.name === name);

  it("should detect commands by a literal name and a getApdu method only", () => {
    expect(
      extraction.commands.filter(entry => entry.origin === SOLANA).map(entry => entry.name),
    ).toEqual([
      "literal",
      "fromIdentifier",
      "fromSpread",
      "fromFactory",
      "masked",
      "stub",
      "unresolvedBuilder",
      "headerlessBuilder",
    ]);
    expect(command("literal")).toMatchObject({
      origin: SOLANA,
      file: `${SOLANA}/src/internal/commands/AnyFileName.ts`,
      line: 9,
    });
  });

  it("should read P1/P2 value sets and use a wildcard when a field is incomplete", () => {
    expect(command("literal")?.pairs).toEqual([{ cla: 0xe0, ins: 0x02, p1: [0x00, 0x80] }]);
    expect(command("fromIdentifier")?.pairs).toEqual([{ cla: 0xe0, ins: 0x03, p1: [0], p2: [0] }]);
  });

  it("should read headers through spreads and header factories called with arguments", () => {
    expect(command("fromSpread")?.pairs).toEqual([{ cla: 0xe0, ins: 0x07, p1: [1], p2: [2] }]);
    expect(command("fromFactory")?.pairs).toEqual([{ cla: 0xe0, ins: 0x08, p1: [0, 1], p2: [0] }]);
  });

  it("should mask values above one byte and report them", () => {
    expect(command("masked")?.pairs).toEqual([{ cla: 0xe0, ins: 0xdd }]);
    expect(extraction.findings).toEqual([
      expect.objectContaining({ level: "warning", code: "masked-value", origin: SOLANA, line: 31 }),
    ]);
  });

  it("should flag stubs and keep builders that cannot be read as non-stub commands without pairs", () => {
    expect(command("stub")).toMatchObject({ stub: true, pairs: [] });
    expect(command("unresolvedBuilder")).toMatchObject({ stub: false, pairs: [] });
    expect(command("headerlessBuilder")).toMatchObject({ stub: false, pairs: [] });
  });

  it("should only read a true triggersDisconnection property", () => {
    expect(command("literal")?.triggersDisconnection).toBe(true);
    expect(command("fromIdentifier")?.triggersDisconnection).toBe(false);
    expect(command("fromSpread")?.triggersDisconnection).toBe(false);
  });

  it("should never extract test sources shipped in the source maps", () => {
    const dir = "/store/kit";
    const files = makeKitPackage({
      dir,
      name: TRON,
      version: "1.0.0",
      layout: "internal",
      files: {
        "src/index.ts": "export {};",
        "src/internal/Real.ts":
          'export class Real { readonly name = "real"; getApdu() { return { cla: 0xe0, ins: 0x01 }; } }',
        "src/internal/Real.test.ts":
          'export class Fake { readonly name = "fake"; getApdu() { return { cla: 0xe0, ins: 0x02 }; } }',
      },
    });
    const io = createMemoryIo({ files });
    const loaded = loadPackageSources(io, {
      name: TRON,
      version: "1.0.0",
      dir,
      workspace: false,
      manifest: JSON.parse(files[`${dir}/package.json`]),
    });
    expect(run([loaded]).commands.map(entry => entry.name)).toEqual(["real"]);
  });
});

describe("extractKits app names", () => {
  it("should read APP_NAME at any scope and appName in api profiles only", () => {
    const extraction = run([
      kit(SOLANA, {
        "src/internal/constants.ts":
          'export const APP_NAME = "Solana";\nfunction nested() { const APP_NAME = "Solana"; return APP_NAME; }',
      }),
      kit(TRUSTED, {
        "src/api/profiles/Sync.ts": 'export const profile = { appName: "Ledger Sync" };',
        "src/internal/other.ts": 'export const notAProfile = { appName: "Ignored" };',
        "src/internal/nested.ts":
          'export function f() { const APP_NAME = "Nested"; return APP_NAME; }',
      }),
    ]);
    expect(extraction.appNames.get(SOLANA)).toEqual(["Solana"]);
    expect(extraction.appNames.get(TRUSTED)).toEqual(["Ledger Sync", "Nested"]);
  });
});

describe("extractKits status words", () => {
  const extraction = run([
    dmk(),
    kit(SOLANA, {
      "src/internal/errors.ts": [
        'const SEED_CODE = "6a85";',
        "declare const external: { message: string };",
        "export const SOLANA_APP_ERRORS = {",
        '  "6985": { message: "Denied" },',
        '  "0x6986": { message: "Command not allowed" },',
        '  [SEED_CODE]: { message: "Seed mismatch" },',
        '  "not-a-code": { message: "Ignored" },',
        '  "6a80": "Not an object",',
        '  "6a81": { message: 42 },',
        '  "6a82": external,',
        "  shorthand,",
        "};",
        'export const NOT_A_MAP = { name: "x" };',
        "let uninitialised;",
        "",
      ].join("\n"),
      "src/internal/commands/Sign.ts": [
        'const SIGN_ERRORS = { "6a84": { message: "Too long" } };',
        'export class Sign { readonly name = "sign"; getApdu() { return { cla: 0xe0, ins: 0x06 }; } }',
      ].join("\n"),
    }),
  ]);

  it("should route DMK maps outside command files to global", () => {
    expect(extraction.statusMessages.global).toEqual({
      "5515": "Device is locked.",
      "6e00": "CLA not supported",
    });
  });

  it("should normalise keys, read computed keys and route other kits by origin", () => {
    expect(extraction.statusMessages.byOrigin).toEqual({
      [SOLANA]: { "6985": "Denied", "6986": "Command not allowed", "6a85": "Seed mismatch" },
    });
  });

  it("should attach maps declared in a command file to that file's commands", () => {
    const sign = extraction.commands.find(entry => entry.name === "sign");
    const openApp = extraction.commands.find(entry => entry.name === "openApp");
    expect(sign?.statusMessages).toEqual({ "6a84": "Too long" });
    expect(openApp?.statusMessages).toEqual({ "6807": "Unknown application name" });
  });
});

describe("extractKits log tags, dashboard names and log anchors", () => {
  const logger = (prefix: string) =>
    `type Dmk = { getLoggerFactory(): (tags: string[]) => unknown };\nexport const make = (dmk: Dmk) => dmk.getLoggerFactory()(["${prefix}", "tag"]);`;

  it("should map a kit's own logger prefix to its single app and drop shared prefixes", () => {
    const extraction = run([
      kit(SOLANA, {
        "src/app.ts": 'export const APP_NAME = "Solana";',
        "src/di.ts": logger("SignerSolana"),
        "src/context.ts": logger("ContextModule"),
        "src/other.ts": [
          "declare const factory: () => (tags: string[]) => unknown;",
          "declare const dmk: { getOther(): (tags: string[]) => unknown; getLoggerFactory(): (tag: string) => unknown };",
          'export const a = factory()(["NotFromDmk"]);',
          'export const b = dmk.getOther()(["Other"]);',
          'export const c = dmk.getLoggerFactory()("NotAnArray");',
          "export const d = dmk.getLoggerFactory()();",
        ].join("\n"),
      }),
      kit(TRON, {
        "src/app.ts": 'export const APP_NAME = "Tron";',
        "src/context.ts": logger("ContextModule"),
      }),
      kit(TRUSTED, {
        "src/app.ts":
          'export const APP_NAME = "One";\nexport function two() { const APP_NAME = "Two"; return APP_NAME; }',
        "src/di.ts": logger("SignerTwoApps"),
      }),
    ]);
    expect(extraction.logTagApps).toEqual({ SignerSolana: "Solana" });
  });

  it("should read dashboard names from the DMK isDashboardName, through includes or has", () => {
    const withSet = kit(DMK_PACKAGE, {
      ...dmkFiles(),
      "src/api/utils/AppName.ts": [
        'const NAMES = new Set(["BOLOS", "OLOS\\u0000"]);',
        "export function isDashboardName(name: string) { return NAMES.has(name.trim()); }",
      ].join("\n"),
    });
    expect(run([withSet]).dashboardNames).toEqual(["BOLOS", "OLOS\u0000"]);
    expect(run([dmk()]).dashboardNames).toEqual(["BOLOS", "OLOS"]);
    const outsideDmk = kit(SOLANA, {
      "src/a.ts": 'export const isDashboardName = (n: string) => ["X"].includes(n);',
    });
    expect(run([outsideDmk]).dashboardNames).toEqual([]);
  });

  it("should list every log anchor the installed DMK does not contain", () => {
    expect(run([dmk()]).missingLogAnchors).toEqual([]);
    const withoutLogs = kit(DMK_PACKAGE, {
      ...dmkFiles(),
      "src/api/utils/apduLogs.ts": 'export const SENT = "[exchange] => ";',
    });
    expect(run([withoutLogs]).missingLogAnchors).toEqual(
      Object.values(DMK_LOG_FORMAT).filter(anchor => anchor !== DMK_LOG_FORMAT.sentPrefix),
    );
    expect(run([]).missingLogAnchors).toEqual(Object.values(DMK_LOG_FORMAT));
  });
});

describe("shipsCommands", () => {
  const COMMAND = [
    "export class Probe {",
    '  readonly name = "probe";',
    "  getApdu() { return { cla: 0xe0, ins: 0x42, p1: 0x00, p2: 0x00 }; }",
    "}",
  ].join("\n");

  it("should accept a package whose source maps carry a command class with a header", () => {
    expect(shipsCommands(kit("@ledgerhq/renamed-kit", { "src/Probe.ts": COMMAND }))).toBe(true);
  });

  it.each([
    [
      "only calls getApdu",
      { "src/use.ts": "declare const command: { getApdu(): void };\ncommand.getApdu();" },
    ],
    [
      "has commands without a header",
      { "src/Stub.ts": 'export class Stub { readonly name = "stub"; getApdu() { return {}; } }' },
    ],
    ["never mentions getApdu", { "src/transport.ts": "export class Transport { sendApdu() {} }" }],
  ])("should refuse a package that %s", (_, files) => {
    expect(shipsCommands(kit("@ledgerhq/not-a-kit", files))).toBe(false);
  });

  it("should refuse a package that ships no source map with sources", () => {
    const withoutMaps = { ...kit("@ledgerhq/no-maps", { "src/Probe.ts": COMMAND }), mapCount: 0 };
    expect(shipsCommands(withoutMaps)).toBe(false);
  });
});
