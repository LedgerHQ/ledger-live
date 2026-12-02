import {
  DEFAULT_CATALOG,
  DMK,
  ETH_KIT,
  ROOT,
  WEB_TOOLS,
  baseWorkspace,
  kitSource,
  makeKitPackage,
  manifestJson,
  storeDir,
  workspaceYaml,
} from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import { ALLOW_ERRORS_VARIABLE, OUTPUT_FILE, runGenerator } from "./generate.mts";
import { HW_APP_DEVICE_APPS } from "./legacyApps.mts";

const OUT = `${WEB_TOOLS}/${OUTPUT_FILE}`;
const SOLANA_KIT = "@ledgerhq/device-signer-kit-solana";

function generate(
  workspace = baseWorkspace(),
  env: Record<string, string | undefined> = {},
  check = false,
) {
  const io = createMemoryIo(workspace);
  return { io, report: runGenerator({ packageDir: WEB_TOOLS, io, env, check }) };
}

function withoutDashboardNames() {
  const workspace = baseWorkspace();
  delete workspace.files[`${storeDir(DMK, "1.0.0")}/lib/esm/src/api/utils/AppName.js.map`];
  return workspace;
}

function withStaleDmk() {
  const workspace = baseWorkspace();
  workspace.files[`${ROOT}/pnpm-workspace.yaml`] = workspaceYaml(
    ["apps/*", "libs/*", "libs/ledgerjs/**"],
    {
      ...DEFAULT_CATALOG,
      [DMK]: "1.1.0",
    },
  );
  return workspace;
}

describe("runGenerator", () => {
  it("should write a registry built from the installed kits and the checked-out sources", () => {
    const { io, report } = generate();
    expect(report.findings.filter(finding => finding.level === "error")).toEqual([]);
    expect(report.written).toBe(true);
    expect(report.outFile).toBe(OUT);
    expect(io.writes).toEqual([OUT]);
    expect(io.files.get(OUT)?.startsWith('import type { ApduRegistry } from "./types";')).toBe(
      true,
    );
    expect(report.registry.common.b001).toEqual([
      { name: "getAppAndVersion", origin: DMK, p1: [0], p2: [0] },
    ]);
    expect(report.registry.apps.Ethereum.e004).toEqual([
      { name: "signTransaction", origin: ETH_KIT, p1: [0, 0x80], p2: [0] },
    ]);
    expect(report.registry.apps.Ethereum.e006).toEqual([
      { name: "getAppConfiguration", origin: "hw-app-eth", p1: [0], p2: [0] },
    ]);
    expect(report.registry.statusMessages.generic["6985"]).toBe(
      "Condition of use not satisfied (denied by the user?)",
    );
    expect(report.stats).toEqual({
      commands: 3,
      commandsWithPairs: 3,
      legacySites: 2,
      legacyResolved: 2,
    });
  });

  it("should print one summary line per source and a totals line", () => {
    const { report } = generate();
    expect(report.summary).toContain(`${DMK}@1.0.0 · 2 commands · os · 0 unresolved`);
    expect(report.summary).toContain("hw-app-eth@1.0.0 · 1 commands · Ethereum · 0 unresolved");
    expect(report.summary).toContain(
      "libs/ledger-live-common/src/hw · 1 commands · os · 0 unresolved",
    );
    const staleMappings = Object.keys(HW_APP_DEVICE_APPS).length - 1;
    expect(report.summary.at(-1)).toBe(
      `6 sources · kit commands 3/3 · legacy sites 2/2 · 0 errors · ${staleMappings} warnings`,
    );
  });

  it("should store warnings as registry diagnostics", () => {
    const { report } = generate();
    expect(report.registry.diagnostics.map(diagnostic => diagnostic.code)).toEqual(
      Object.keys(HW_APP_DEVICE_APPS)
        .filter(name => name !== "hw-app-eth")
        .map(() => "stale-hw-mapping"),
    );
  });

  it("should not rewrite an unchanged registry", () => {
    const workspace = baseWorkspace();
    const io = createMemoryIo(workspace);
    runGenerator({ packageDir: WEB_TOOLS, io, env: {}, check: false });
    const second = runGenerator({ packageDir: WEB_TOOLS, io, env: {}, check: false });
    expect(second.written).toBe(false);
    expect(io.writes).toEqual([OUT]);
  });

  it("should never write in check mode", () => {
    const { io, report } = generate(baseWorkspace(), {}, true);
    expect(report.written).toBe(false);
    expect(io.writes).toEqual([]);
  });

  it("should not write when an error remains", () => {
    const { io, report } = generate(withoutDashboardNames());
    expect(report.findings).toContainEqual(
      expect.objectContaining({ level: "error", code: "dashboard-names-missing" }),
    );
    expect(report.written).toBe(false);
    expect(io.writes).toEqual([]);
  });

  it("should fail on a stale install in CI and on Vercel but only warn locally", () => {
    const level = (env: Record<string, string | undefined>) =>
      generate(withStaleDmk(), env).report.findings.find(
        finding => finding.code === "stale-install",
      )?.level;
    expect(level({ CI: "1" })).toBe("error");
    expect(level({ VERCEL: "1" })).toBe("error");
    expect(level({})).toBe("warning");
  });

  it("should downgrade errors with the local escape hatch and ignore it in CI", () => {
    const local = generate(withoutDashboardNames(), { [ALLOW_ERRORS_VARIABLE]: "1" }).report;
    expect(local.written).toBe(true);
    expect(local.registry.diagnostics).toContainEqual(
      expect.objectContaining({ code: "dashboard-names-missing" }),
    );
    const ci = generate(withoutDashboardNames(), {
      [ALLOW_ERRORS_VARIABLE]: "1",
      CI: "true",
    }).report;
    expect(ci.written).toBe(false);
    expect(ci.findings).toContainEqual(
      expect.objectContaining({ level: "error", code: "dashboard-names-missing" }),
    );
  });

  it("should fail when the generic status words of hw-transport cannot be read", () => {
    const workspace = baseWorkspace();
    workspace.modules = {};
    const { report } = generate(workspace);
    expect(report.registry.statusMessages.generic).toEqual({});
    expect(report.findings).toContainEqual(
      expect.objectContaining({ level: "error", code: "generic-status-unavailable" }),
    );
  });
});

describe("runGenerator zero-dev regressions", () => {
  it("should name a new Command declared in a file with any name, with no configuration change", () => {
    const workspace = baseWorkspace();
    Object.assign(
      workspace.files,
      kitSource(
        storeDir(ETH_KIT, "2.0.0"),
        "internal",
        "src/internal/brand-new-feature/whatever.ts",
        'export class Anything { readonly name = "brandNewCommand"; getApdu() { return { cla: 0xe0, ins: 0x99, p1: 0x00, p2: 0x00 }; } }',
      ),
    );
    expect(generate(workspace).report.registry.apps.Ethereum.e099).toEqual([
      { name: "brandNewCommand", origin: ETH_KIT, p1: [0], p2: [0] },
    ]);
  });

  it("should pick up a kit that a live-signer package starts to depend on", () => {
    const workspace = baseWorkspace();
    const signerDir = `${ROOT}/libs/live-signer-evm`;
    const solanaDir = storeDir(SOLANA_KIT, "1.0.0");
    workspace.files[`${signerDir}/package.json`] = manifestJson({
      name: "@ledgerhq/live-signer-evm",
      version: "1.0.0",
      dependencies: { [ETH_KIT]: "catalog:", [SOLANA_KIT]: "1.0.0" },
    });
    Object.assign(
      workspace.files,
      makeKitPackage({
        dir: solanaDir,
        name: SOLANA_KIT,
        version: "1.0.0",
        layout: "api",
        files: {
          "src/index.ts": "export {};",
          "src/api/app/constants.ts": 'export const APP_NAME = "Solana";',
          "src/api/app/command/SignCommand.ts":
            'export class SignCommand { readonly name = "signSolana"; getApdu() { return { cla: 0xe0, ins: 0x06, p1: 0x01, p2: 0x00 }; } }',
        },
      }),
    );
    workspace.symlinks[`${signerDir}/node_modules/${SOLANA_KIT}`] = solanaDir;
    const { report } = generate(workspace);
    expect(report.registry.apps.Solana.e006).toEqual([
      { name: "signSolana", origin: SOLANA_KIT, p1: [1], p2: [0] },
    ]);
    expect(report.registry.sources).toContainEqual(
      expect.objectContaining({
        origin: SOLANA_KIT,
        version: "1.0.0",
        layer: "app",
        apps: ["Solana"],
      }),
    );
  });

  it("should name a new transport.send added to a hw-app", () => {
    const workspace = baseWorkspace();
    workspace.files[`${ROOT}/libs/ledgerjs/packages/hw-app-eth/src/challenge.ts`] = [
      "type Transport = { send(cla: number, ins: number, p1: number, p2: number): Promise<number[]> };",
      "export async function getChallenge(transport: Transport) { return transport.send(0xe0, 0x20, 0x00, 0x00); }",
    ].join("\n");
    expect(generate(workspace).report.registry.apps.Ethereum.e020).toEqual([
      { name: "getChallenge", origin: "hw-app-eth", p1: [0], p2: [0] },
    ]);
  });
});
