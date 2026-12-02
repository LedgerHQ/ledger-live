import { assembleRegistry } from "./assemble.mts";
import { DMK_LOG_FORMAT } from "./dmkLogFormat.mts";
import type { KitExtraction } from "./extractKits.mts";
import type { LegacyExtraction } from "./extractLegacy.mts";
import { STRUCTURAL_ERRORS, checkGuardrails, computeStats } from "./guardrails.mts";
import type { GuardrailInput } from "./guardrails.mts";
import type { ExtractedCommand, FindingCode, LegacyOrigin, VirtualPackage } from "./types.mts";

const DMK = "@ledgerhq/device-management-kit";
const SOLANA = "@ledgerhq/device-signer-kit-solana";
const CONTACTS = "@ledgerhq/device-contacts-kit";

function pkg(name: string, overrides: Partial<VirtualPackage> = {}): VirtualPackage {
  return {
    name,
    version: "1.0.0",
    root: `/${name}`,
    files: new Map(),
    mapCount: 3,
    emptyMaps: 1,
    missingContent: [],
    ...overrides,
  };
}

function command(
  origin: string,
  name: string,
  cla: number,
  ins: number,
  overrides: Partial<ExtractedCommand> = {},
): ExtractedCommand {
  return {
    origin,
    name,
    file: `${origin}/src/${name}.ts`,
    line: 3,
    pairs: [{ cla, ins }],
    triggersDisconnection: false,
    stub: false,
    statusMessages: {},
    ...overrides,
  };
}

function origin(name: string, apps: LegacyOrigin["apps"], hwPackage = true): LegacyOrigin {
  return { origin: name, dir: `/repo/${name}`, apps, hwPackage, files: new Map() };
}

type Overrides = {
  kitPackages?: VirtualPackage[];
  commands?: ExtractedCommand[];
  appNames?: [string, string[]][];
  kits?: Partial<KitExtraction>;
  legacy?: Partial<LegacyExtraction>;
  legacyOrigins?: LegacyOrigin[];
  staleMappings?: string[];
  generic?: Record<string, string> | undefined;
};

function guardrailInput(overrides: Overrides = {}): GuardrailInput {
  const kitPackages = overrides.kitPackages ?? [pkg(DMK), pkg(SOLANA)];
  const kits: KitExtraction = {
    commands: overrides.commands ?? [
      command(DMK, "getAppAndVersion", 0xb0, 0x01),
      command(DMK, "openApp", 0xe0, 0xd8),
      command(SOLANA, "signTransaction", 0xe0, 0x06),
    ],
    appNames: new Map(
      overrides.appNames ?? [
        [DMK, []],
        [SOLANA, ["Solana"]],
      ],
    ),
    statusMessages: { global: { "5515": "Device is locked." }, byOrigin: {} },
    logTagApps: {},
    dashboardNames: ["BOLOS"],
    missingLogAnchors: [],
    findings: [],
    ...overrides.kits,
  };
  const legacy: LegacyExtraction = {
    sends: [
      {
        origin: "hw-app-btc",
        file: "x",
        line: 1,
        label: "getWalletPublicKey",
        pairs: [{ cla: 0xe0, ins: 0x40 }],
        triggersDisconnection: false,
      },
    ],
    inherits: [],
    statusMessages: {},
    findings: [],
    siteCounts: { "hw-app-btc": { sites: 10, resolved: 9 } },
    extraOrigins: [],
    ...overrides.legacy,
  };
  const legacyOrigins = overrides.legacyOrigins ?? [origin("hw-app-btc", ["Bitcoin"])];
  const generic = "generic" in overrides ? overrides.generic : { "6985": "Denied" };
  const registry = assembleRegistry({
    kits,
    kitPackages,
    legacy,
    legacyOrigins,
    generic: generic ?? {},
    logFormat: DMK_LOG_FORMAT,
    diagnostics: [],
  });
  return {
    kitPackages,
    kits,
    legacy,
    legacyOrigins,
    staleMappings: overrides.staleMappings ?? [],
    registry,
    generic,
  };
}

const codes = (overrides: Overrides) =>
  checkGuardrails(guardrailInput(overrides)).map(finding => finding.code);

describe("checkGuardrails", () => {
  it("should raise nothing on a healthy registry", () => {
    expect(checkGuardrails(guardrailInput())).toEqual([]);
  });

  it("should fail on kits without source maps, without sourcesContent or without commands", () => {
    const findings = checkGuardrails(
      guardrailInput({
        kitPackages: [
          pkg(DMK),
          pkg(SOLANA, { mapCount: 4, emptyMaps: 4, missingContent: ["src/a.ts", "src/b.ts"] }),
        ],
        commands: [
          command(DMK, "getAppAndVersion", 0xb0, 0x01),
          command(DMK, "openApp", 0xe0, 0xd8),
        ],
      }),
    );
    expect(findings).toEqual([
      expect.objectContaining({ level: "error", code: "no-source-maps", origin: SOLANA }),
      expect.objectContaining({
        level: "error",
        code: "missing-sources-content",
        message: `${SOLANA} source maps lack sourcesContent for src/a.ts, src/b.ts`,
      }),
      expect.objectContaining({ level: "error", code: "kit-without-commands", origin: SOLANA }),
    ]);
  });

  it("should warn about a non-OS kit without APP_NAME and about stub commands", () => {
    const findings = checkGuardrails(
      guardrailInput({
        kitPackages: [pkg(DMK), pkg(SOLANA), pkg(CONTACTS)],
        appNames: [
          [DMK, []],
          [SOLANA, ["Solana"]],
        ],
        commands: [
          command(DMK, "getAppAndVersion", 0xb0, 0x01),
          command(DMK, "openApp", 0xe0, 0xd8),
          command(SOLANA, "signTransaction", 0xe0, 0x06),
          command(SOLANA, "signMessage", 0xe0, 0x07, { stub: true, pairs: [] }),
          command(CONTACTS, "renameContact", 0xe0, 0x2e),
        ],
      }),
    );
    expect(findings).toEqual([
      expect.objectContaining({ level: "warning", code: "kit-without-app-name", origin: CONTACTS }),
      expect.objectContaining({
        level: "warning",
        code: "stub-command",
        file: `${SOLANA}/src/signMessage.ts`,
        line: 3,
      }),
    ]);
  });

  it("should warn about unmapped, stale and silent hw packages with the line to change", () => {
    const findings = checkGuardrails(
      guardrailInput({
        legacyOrigins: [
          origin("hw-app-btc", ["Bitcoin"]),
          origin("hw-app-new", undefined),
          origin("hw-app-silent", ["Silent"]),
          origin("libs/device-core/src", "os", false),
        ],
        staleMappings: ["hw-app-gone"],
      }),
    );
    expect(findings).toEqual([
      expect.objectContaining({
        level: "warning",
        code: "unmapped-hw-package",
        file: "apps/web-tools/scripts/apdu-registry/legacyApps.mts",
        message: expect.stringContaining(
          'add "hw-app-new": ["<device app name>"], to HW_APP_DEVICE_APPS',
        ),
      }),
      expect.objectContaining({
        level: "warning",
        code: "hw-package-without-sends",
        file: "libs/ledgerjs/packages/hw-app-silent",
      }),
      expect.objectContaining({
        level: "warning",
        code: "stale-hw-mapping",
        origin: "hw-app-gone",
      }),
    ]);
  });

  it("should check installed hw packages like checked-out ones and name the package", () => {
    const installed = (name: string, apps: LegacyOrigin["apps"]): LegacyOrigin => ({
      ...origin(name, apps),
      installed: pkg(`@ledgerhq/${name}`),
    });
    const findings = checkGuardrails(
      guardrailInput({
        legacy: {
          extraOrigins: [
            installed("hw-npm-new", undefined),
            installed("hw-npm-silent", ["Silent"]),
          ],
        },
      }),
    );
    expect(findings).toEqual([
      expect.objectContaining({
        code: "unmapped-hw-package",
        origin: "hw-npm-new",
        message: expect.stringContaining('add "hw-npm-new": ["<device app name>"]'),
      }),
      expect.objectContaining({
        code: "hw-package-without-sends",
        origin: "hw-npm-silent",
        file: "@ledgerhq/hw-npm-silent",
      }),
    ]);
  });

  it("should fail when fewer than 90% of non-stub kit commands have a header", () => {
    const resolved = (index: number) => command(SOLANA, `ok${index}`, 0xe0, index);
    const unresolved = (index: number) => command(SOLANA, `ko${index}`, 0xe0, 0, { pairs: [] });
    const base = [
      command(DMK, "getAppAndVersion", 0xb0, 0x01),
      command(DMK, "openApp", 0xe0, 0xd8),
    ];
    const atThreshold = [...base, ...[1, 2, 3, 4, 5, 6, 7].map(resolved), unresolved(1)];
    const belowThreshold = [...atThreshold, unresolved(2)];
    const stubs = [...atThreshold, command(SOLANA, "stub", 0, 0, { stub: true, pairs: [] })];
    expect(codes({ commands: atThreshold })).not.toContain("commands-regression");
    expect(codes({ commands: stubs })).toEqual(["stub-command"]);
    expect(codes({ commands: belowThreshold })).toContain("commands-regression");
  });

  it("should fail when fewer than 90% of the send sites of mapped origins resolve", () => {
    const legacyOrigins = [origin("hw-app-btc", ["Bitcoin"]), origin("hw-app-new", undefined)];
    const healthy = {
      "hw-app-btc": { sites: 10, resolved: 9 },
      "hw-app-new": { sites: 10, resolved: 0 },
    };
    const regressed = { "hw-app-btc": { sites: 10, resolved: 8 } };
    expect(codes({ legacyOrigins, legacy: { siteCounts: healthy } })).toEqual([
      "unmapped-hw-package",
    ]);
    expect(codes({ legacy: { siteCounts: regressed } })).toEqual(["legacy-regression"]);
  });

  it("should fail when the DMK log format, dashboard names or generic status words are missing", () => {
    expect(
      checkGuardrails(
        guardrailInput({ kits: { missingLogAnchors: ["[exchange] => "], dashboardNames: [] } }),
      ),
    ).toEqual([
      expect.objectContaining({
        level: "error",
        code: "dmk-log-format",
        message: 'the installed DMK no longer logs "[exchange] => "',
      }),
      expect.objectContaining({ level: "error", code: "dashboard-names-missing" }),
    ]);
    expect(codes({ generic: undefined })).toEqual(["generic-status-unavailable"]);
    expect(codes({ generic: { "9000": "OK" } })).toEqual(["generic-status-unavailable"]);
  });

  it("should check every sentinel by origin and key, never by name", () => {
    const renamed = [
      command(DMK, "renamedVersion", 0xb0, 0x01),
      command(DMK, "renamedOpen", 0xe0, 0xd8),
      command(SOLANA, "s", 0xe0, 0x06),
    ];
    expect(codes({ commands: renamed })).toEqual([]);
    const fromOtherOrigin = [
      command(SOLANA, "getAppAndVersion", 0xb0, 0x01),
      command(SOLANA, "openApp", 0xe0, 0xd8),
      command(DMK, "other", 0xe0, 0x01),
    ];
    const findings = checkGuardrails(
      guardrailInput({
        commands: fromOtherOrigin,
        kits: { statusMessages: { global: {}, byOrigin: {} } },
      }),
    );
    expect(findings.map(finding => finding.message)).toEqual([
      `common.b001 from ${DMK} is missing`,
      `dashboard.e0d8 from ${DMK} is missing`,
      'statusMessages.global["5515"] is missing',
    ]);
    expect(codes({ commands: [command(SOLANA, "s", 0xe0, 0x06)] })).toEqual([
      "kit-without-commands",
      "sentinel-missing",
      "sentinel-missing",
    ]);
  });
});

describe("STRUCTURAL_ERRORS", () => {
  it("should list the codes that fail everywhere and leave CI-only and advisory codes out", () => {
    const advisory: FindingCode[] = [
      "stale-install",
      "kit-not-installed",
      "unmapped-hw-package",
      "unresolved-site",
      "multiple-versions",
    ];
    expect(advisory.some(code => STRUCTURAL_ERRORS.has(code))).toBe(false);
    expect(STRUCTURAL_ERRORS.size).toBe(9);
  });
});

describe("computeStats", () => {
  it("should count non-stub kit commands and only the send sites of mapped origins", () => {
    const input = guardrailInput({
      commands: [
        command(DMK, "a", 0xe0, 1),
        command(DMK, "b", 0xe0, 2, { pairs: [] }),
        command(DMK, "c", 0, 0, { stub: true, pairs: [] }),
      ],
      legacyOrigins: [origin("hw-app-btc", ["Bitcoin"]), origin("hw-app-new", undefined)],
      legacy: {
        siteCounts: {
          "hw-app-btc": { sites: 4, resolved: 3 },
          "hw-app-new": { sites: 5, resolved: 0 },
          "npm:@x/base": { sites: 2, resolved: 2 },
        },
        extraOrigins: [origin("npm:@x/base", ["X"], false)],
      },
    });
    expect(computeStats(input)).toEqual({
      commands: 2,
      commandsWithPairs: 1,
      legacySites: 6,
      legacyResolved: 5,
    });
  });
});
