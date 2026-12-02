import ts from "typescript";
import type { ApduRegistryDiagnostic } from "../../src/pages/logsviewer-apdus/types.ts";
import {
  assembleRegistry,
  kitLayer,
  legacyLayer,
  renderRegistryModule,
  sortKeys,
} from "./assemble.mts";
import type { AssembleInput } from "./assemble.mts";
import { DMK_LOG_FORMAT } from "./dmkLogFormat.mts";
import type { KitExtraction } from "./extractKits.mts";
import type { LegacyExtraction } from "./extractLegacy.mts";
import type { ExtractedCommand, LegacyOrigin, LegacySend, VirtualPackage } from "./types.mts";

const DMK = "@ledgerhq/device-management-kit";
const ETH = "@ledgerhq/device-signer-kit-ethereum";
const CONTACTS = "@ledgerhq/device-contacts-kit";

function pkg(name: string, version = "1.0.0"): VirtualPackage {
  return {
    name,
    version,
    root: `/${name}`,
    files: new Map(),
    mapCount: 1,
    emptyMaps: 0,
    missingContent: [],
  };
}

function command(
  origin: string,
  name: string,
  overrides: Partial<ExtractedCommand> = {},
): ExtractedCommand {
  return {
    origin,
    name,
    file: `${origin}/src/${name}.ts`,
    line: 1,
    pairs: [{ cla: 0xe0, ins: 0x01 }],
    triggersDisconnection: false,
    stub: false,
    statusMessages: {},
    ...overrides,
  };
}

function send(origin: string, label: string, overrides: Partial<LegacySend> = {}): LegacySend {
  return {
    origin,
    file: `libs/${origin}/src/${label}.ts`,
    line: 1,
    label,
    pairs: [{ cla: 0xe0, ins: 0x01 }],
    triggersDisconnection: false,
    ...overrides,
  };
}

function legacyOrigin(origin: string, apps: LegacyOrigin["apps"], version?: string): LegacyOrigin {
  return {
    origin,
    dir: `/repo/${origin}`,
    version,
    apps,
    hwPackage: origin.startsWith("hw-"),
    files: new Map(),
  };
}

function kits(commands: ExtractedCommand[], appNames: [string, string[]][] = []): KitExtraction {
  return {
    commands,
    appNames: new Map(appNames),
    statusMessages: {
      global: { "5515": "Device is locked." },
      byOrigin: { [ETH]: { "6a80": "Invalid data" } },
    },
    logTagApps: { SignerEth: "Ethereum" },
    dashboardNames: ["BOLOS"],
    missingLogAnchors: [],
    findings: [],
  };
}

function legacy(sends: LegacySend[], overrides: Partial<LegacyExtraction> = {}): LegacyExtraction {
  return {
    sends,
    inherits: [],
    statusMessages: {},
    findings: [],
    siteCounts: {},
    extraOrigins: [],
    ...overrides,
  };
}

function input(overrides: Partial<AssembleInput> = {}): AssembleInput {
  return {
    kits: kits([]),
    kitPackages: [],
    legacy: legacy([]),
    legacyOrigins: [],
    generic: { "6985": "Condition of use not satisfied (denied by the user?)" },
    logFormat: DMK_LOG_FORMAT,
    diagnostics: [],
    ...overrides,
  };
}

describe("kitLayer and legacyLayer", () => {
  it("should place OS kits on the dashboard, named kits in apps and the rest across apps", () => {
    expect(kitLayer(DMK, [])).toBe("os");
    expect(kitLayer("@ledgerhq/dmk-ledger-wallet", ["Security Key"])).toBe("os");
    expect(kitLayer(ETH, ["Ethereum"])).toBe("app");
    expect(kitLayer(CONTACTS, [])).toBe("cross-app");
    expect(legacyLayer("os")).toBe("os");
    expect(legacyLayer(["Bitcoin"])).toBe("app");
    expect(legacyLayer(undefined)).toBe("cross-app");
  });
});

describe("assembleRegistry routing", () => {
  const registry = assembleRegistry(
    input({
      kits: kits(
        [
          command(DMK, "getAppAndVersion", { pairs: [{ cla: 0xb0, ins: 0x01, p1: [0], p2: [0] }] }),
          command(DMK, "openApp", {
            pairs: [{ cla: 0xe0, ins: 0xd8 }],
            triggersDisconnection: true,
          }),
          command(ETH, "signTransaction", {
            pairs: [{ cla: 0xe0, ins: 0x04, p1: [0] }],
            statusMessages: { "6985": "Denied" },
          }),
          command(CONTACTS, "renameContact", { pairs: [{ cla: 0xe0, ins: 0x2e }] }),
          command(ETH, "unresolved", { pairs: [] }),
          command(ETH, "stubbed", { pairs: [], stub: true }),
        ],
        [
          [ETH, ["Ethereum", "Ethereum Classic"]],
          [DMK, []],
          [CONTACTS, []],
        ],
      ),
      kitPackages: [
        pkg(DMK, "1.13.0"),
        pkg(ETH, "1.18.3"),
        pkg(CONTACTS, "0.5.0"),
        pkg("@ledgerhq/device-signer-kit-new"),
      ],
      legacy: legacy(
        [
          send("hw-app-eth", "signTransaction", { pairs: [{ cla: 0xe0, ins: 0x04, p1: [0x80] }] }),
          send("hw-bolos", "loadPKI", {
            pairs: [
              { cla: 0xb0, ins: 0x06 },
              { cla: 0xe0, ins: 0x50 },
            ],
          }),
          send("hw-app-new", "doSomething", { pairs: [{ cla: 0xe0, ins: 0x99 }] }),
        ],
        {
          inherits: [{ origin: "hw-app-celo", from: "hw-app-eth" }],
          siteCounts: { "hw-app-eth": { sites: 3, resolved: 2 } },
          statusMessages: { "hw-app-cosmos": { "6986": "Cancel" } },
        },
      ),
      legacyOrigins: [
        legacyOrigin("hw-app-eth", ["Ethereum"], "7.0.0"),
        legacyOrigin("hw-app-celo", ["Celo"], "1.0.0"),
        legacyOrigin("hw-bolos", "os"),
        legacyOrigin("hw-app-new", undefined),
        legacyOrigin("libs/device-core/src", "os"),
      ],
    }),
  );

  it("should route b0 keys to common, OS sources to the dashboard and unmapped sources across apps", () => {
    expect(registry.common).toEqual({
      b001: [{ name: "getAppAndVersion", origin: DMK, p1: [0], p2: [0] }],
      b006: [{ name: "loadPKI", origin: "hw-bolos" }],
    });
    expect(registry.dashboard).toEqual({
      e050: [{ name: "loadPKI", origin: "hw-bolos" }],
      e0d8: [{ name: "openApp", origin: DMK, triggersDisconnection: true }],
    });
    expect(registry.crossApp).toEqual({
      e02e: [{ name: "renameContact", origin: CONTACTS }],
      e099: [{ name: "doSomething", origin: "hw-app-new" }],
    });
  });

  it("should list kit entries before legacy ones under every app of the source and copy inherited entries", () => {
    expect(registry.apps).toEqual({
      Celo: { e004: [{ name: "signTransaction", origin: "hw-app-eth", p1: [0x80] }] },
      Ethereum: {
        e004: [
          { name: "signTransaction", origin: ETH, p1: [0], statusMessages: { "6985": "Denied" } },
          { name: "signTransaction", origin: "hw-app-eth", p1: [0x80] },
        ],
      },
      "Ethereum Classic": {
        e004: [
          { name: "signTransaction", origin: ETH, p1: [0], statusMessages: { "6985": "Denied" } },
        ],
      },
    });
  });

  it("should describe every source with its counts", () => {
    expect(registry.sources).toEqual([
      {
        origin: CONTACTS,
        kind: "dmk-kit",
        version: "0.5.0",
        layer: "cross-app",
        apps: [],
        commands: 1,
        unresolved: 0,
      },
      {
        origin: DMK,
        kind: "dmk-kit",
        version: "1.13.0",
        layer: "os",
        apps: [],
        commands: 2,
        unresolved: 0,
      },
      {
        origin: ETH,
        kind: "dmk-kit",
        version: "1.18.3",
        layer: "app",
        apps: ["Ethereum", "Ethereum Classic"],
        commands: 1,
        unresolved: 1,
      },
      {
        origin: "@ledgerhq/device-signer-kit-new",
        kind: "dmk-kit",
        version: "1.0.0",
        layer: "cross-app",
        apps: [],
        commands: 0,
        unresolved: 0,
      },
      {
        origin: "hw-app-celo",
        kind: "legacy",
        version: "1.0.0",
        layer: "app",
        apps: ["Celo"],
        commands: 1,
        unresolved: 0,
      },
      {
        origin: "hw-app-eth",
        kind: "legacy",
        version: "7.0.0",
        layer: "app",
        apps: ["Ethereum"],
        commands: 1,
        unresolved: 1,
      },
      {
        origin: "hw-app-new",
        kind: "legacy",
        layer: "cross-app",
        apps: [],
        commands: 1,
        unresolved: 0,
      },
      { origin: "hw-bolos", kind: "legacy", layer: "os", apps: [], commands: 1, unresolved: 0 },
      {
        origin: "libs/device-core/src",
        kind: "legacy",
        layer: "os",
        apps: [],
        commands: 0,
        unresolved: 0,
      },
    ]);
  });

  it("should carry the status words, log format, names and tags", () => {
    expect(registry.statusMessages).toEqual({
      global: { "5515": "Device is locked." },
      generic: { "6985": "Condition of use not satisfied (denied by the user?)" },
      byOrigin: { [ETH]: { "6a80": "Invalid data" }, "hw-app-cosmos": { "6986": "Cancel" } },
    });
    expect(registry.logFormat).toEqual(DMK_LOG_FORMAT);
    expect(registry.dashboardNames).toEqual(["BOLOS"]);
    expect(registry.logTagApps).toEqual({ SignerEth: "Ethereum" });
  });
});

describe("assembleRegistry merging and ordering", () => {
  it("should merge entries by case-insensitive name and origin, unite P1/P2 and let a wildcard win", () => {
    const registry = assembleRegistry(
      input({
        kitPackages: [pkg(ETH)],
        kits: kits(
          [
            command(ETH, "SignTx", {
              pairs: [
                { cla: 0xe0, ins: 0x04, p1: [0x80], p2: [1] },
                { cla: 0xe0, ins: 0x04, p1: [0x00] },
              ],
              statusMessages: { "6985": "Denied" },
            }),
            command(ETH, "signTx", {
              pairs: [{ cla: 0xe0, ins: 0x04, p1: [0x00], p2: [0] }],
              triggersDisconnection: true,
              statusMessages: { "6a80": "Invalid" },
            }),
            command(ETH, "provide", {
              pairs: [{ cla: 0xe0, ins: 0x22 }],
              triggersDisconnection: true,
            }),
            command(ETH, "Provide", { pairs: [{ cla: 0xe0, ins: 0x22 }] }),
          ],
          [[ETH, ["Ethereum"]]],
        ),
      }),
    );
    expect(registry.apps.Ethereum).toEqual({
      e004: [
        {
          name: "SignTx",
          origin: ETH,
          p1: [0x00, 0x80],
          triggersDisconnection: true,
          statusMessages: { "6985": "Denied", "6a80": "Invalid" },
        },
      ],
      e022: [{ name: "Provide", origin: ETH, triggersDisconnection: true }],
    });
  });

  it("should order entries by kind, then name, then origin", () => {
    const registry = assembleRegistry(
      input({
        legacyOrigins: [legacyOrigin("hw-b", "os"), legacyOrigin("hw-a", "os")],
        kitPackages: [pkg(DMK)],
        kits: kits([command(DMK, "zeta", { pairs: [{ cla: 0xe0, ins: 0x01 }] })]),
        legacy: legacy([send("hw-b", "alpha"), send("hw-a", "alpha"), send("hw-a", "beta")]),
      }),
    );
    expect(registry.dashboard.e001.map(entry => `${entry.name}@${entry.origin}`)).toEqual([
      "zeta@@ledgerhq/device-management-kit",
      "alpha@hw-a",
      "alpha@hw-b",
      "beta@hw-a",
    ]);
  });

  it("should sort diagnostics by code, origin, file, line and reason", () => {
    const diagnostic = (
      code: string,
      origin: string,
      file: string,
      line: number,
      reason: string,
    ): ApduRegistryDiagnostic => ({
      level: "warning",
      code,
      origin,
      file,
      line,
      reason,
    });
    const diagnostics = [
      diagnostic("b", "o", "f", 1, "r"),
      diagnostic("a", "o", "f", 2, "r"),
      diagnostic("a", "o", "f", 1, "s"),
      diagnostic("a", "o", "f", 1, "r"),
      diagnostic("a", "o", "e", 9, "r"),
      diagnostic("a", "n", "z", 9, "r"),
    ];
    expect(assembleRegistry(input({ diagnostics })).diagnostics).toEqual([
      diagnostics[5],
      diagnostics[4],
      diagnostics[3],
      diagnostics[2],
      diagnostics[1],
      diagnostics[0],
    ]);
  });

  it("should render identical output for shuffled input", () => {
    const commands = [
      command(ETH, "b", { pairs: [{ cla: 0xe0, ins: 0x02, p1: [2, 1] }] }),
      command(ETH, "a", { pairs: [{ cla: 0xe0, ins: 0x01 }] }),
      command(ETH, "B", { pairs: [{ cla: 0xe0, ins: 0x02, p1: [3] }] }),
    ];
    const render = (ordered: ExtractedCommand[]) =>
      renderRegistryModule(
        assembleRegistry(
          input({ kitPackages: [pkg(ETH)], kits: kits(ordered, [[ETH, ["Ethereum"]]]) }),
        ),
      );
    expect(render([...commands].reverse())).toBe(render(commands));
  });
});

describe("renderRegistryModule", () => {
  const registry = assembleRegistry(
    input({
      kitPackages: [pkg(DMK)],
      kits: kits([command(DMK, "openApp", { pairs: [{ cla: 0xe0, ins: 0xd8 }] })], [[DMK, []]]),
    }),
  );
  const rendered = renderRegistryModule({
    ...registry,
    logFormat: { ...registry.logFormat },
    dashboardNames: ["OLOS\u0000"],
  });

  it("should emit a typed module with sorted keys", () => {
    expect(rendered.split("\n").slice(0, 3)).toEqual([
      'import type { ApduRegistry } from "./types";',
      "",
      "export const APDU_REGISTRY: ApduRegistry = {",
    ]);
    expect(rendered).toContain('"dashboardNames": [\n    "OLOS\\u0000"\n  ],');
    expect(rendered.endsWith("};\n")).toBe(true);
  });

  it("should parse without errors and contain no comment", () => {
    const { diagnostics } = ts.transpileModule(rendered, { reportDiagnostics: true });
    expect(diagnostics).toEqual([]);
    const scanner = ts.createScanner(
      ts.ScriptTarget.ESNext,
      false,
      ts.LanguageVariant.Standard,
      rendered,
    );
    const comments: ts.SyntaxKind[] = [];
    for (
      let token = scanner.scan();
      token !== ts.SyntaxKind.EndOfFileToken;
      token = scanner.scan()
    ) {
      if (
        token === ts.SyntaxKind.SingleLineCommentTrivia ||
        token === ts.SyntaxKind.MultiLineCommentTrivia
      ) {
        comments.push(token);
      }
    }
    expect(comments).toEqual([]);
  });
});

describe("sortKeys", () => {
  it("should sort object keys recursively and keep arrays and primitives", () => {
    expect(JSON.stringify(sortKeys({ b: [{ d: 1, c: null }], a: "x" }))).toBe(
      '{"a":"x","b":[{"c":null,"d":1}]}',
    );
  });
});
