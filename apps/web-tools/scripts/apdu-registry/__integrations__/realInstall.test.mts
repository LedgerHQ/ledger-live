import { posix } from "node:path";
import { DMK_PACKAGE } from "../extractKits.mts";
import { runGenerator } from "../generate.mts";
import type { GeneratorRun } from "../generate.mts";
import { createNodeIo } from "../io.mts";
import { findWorkspaceRoot } from "../workspace.mts";

const GENERATION_TIMEOUT_MS = 180_000;

describe("runGenerator on the real install and checkout", () => {
  let report: GeneratorRun;

  beforeAll(() => {
    const io = createNodeIo();
    const packageDir = posix.join(findWorkspaceRoot(io, process.cwd()), "apps/web-tools");
    report = runGenerator({ packageDir, io, env: { CI: "1" }, check: true });
  }, GENERATION_TIMEOUT_MS);

  it("should raise no error in strict mode", () => {
    expect(report.findings.filter(finding => finding.level === "error")).toEqual([]);
  });

  it("should never write in check mode", () => {
    expect(report.written).toBe(false);
  });

  it("should find at least one command in every installed kit", () => {
    const kits = report.registry.sources.filter(source => source.kind === "dmk-kit");
    expect(kits.length).toBeGreaterThan(0);
    expect(kits.filter(source => source.commands === 0)).toEqual([]);
  });

  it("should give every mapped hw-* origin at least one entry", () => {
    const mapped = report.registry.sources.filter(
      source =>
        source.kind === "legacy" && source.origin.startsWith("hw-") && source.layer !== "cross-app",
    );
    expect(mapped.length).toBeGreaterThan(0);
    expect(mapped.filter(source => source.commands === 0)).toEqual([]);
  });

  it("should keep the sentinels keyed by origin and key", () => {
    const { common, dashboard, statusMessages } = report.registry;
    expect(common.b001?.some(entry => entry.origin === DMK_PACKAGE)).toBe(true);
    expect(dashboard.e0d8?.some(entry => entry.origin === DMK_PACKAGE)).toBe(true);
    expect(statusMessages.global["5515"]).toEqual(expect.any(String));
  });

  it("should resolve at least 90% of the legacy send sites", () => {
    expect(report.stats.legacySites).toBeGreaterThan(0);
    expect(report.stats.legacyResolved / report.stats.legacySites).toBeGreaterThanOrEqual(0.9);
  });
});
