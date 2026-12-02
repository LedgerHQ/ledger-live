import { posix } from "node:path";
import type {
  ApduRegistry,
  ApduRegistryDiagnostic,
} from "../../src/pages/logsviewer-apdus/types.ts";
import { createAnalysisProgram, createEvaluator, createKitResolver } from "./analysis.mts";
import { assembleRegistry, renderRegistryModule } from "./assemble.mts";
import { DMK_LOG_FORMAT } from "./dmkLogFormat.mts";
import { extractKits, shipsCommands } from "./extractKits.mts";
import { extractLegacy, loadLegacyOrigins, readGenericStatuses } from "./extractLegacy.mts";
import { checkGuardrails, computeStats } from "./guardrails.mts";
import type { GuardrailStats } from "./guardrails.mts";
import { loadPackageSources } from "./packageSources.mts";
import type { Finding, GeneratorOptions, GeneratorReport } from "./types.mts";
import {
  WORKSPACE_FILE,
  discoverKits,
  findWorkspaceRoot,
  indexInstalledPackages,
  listWorkspacePackages,
  readCatalog,
  readWorkspaceGlobs,
} from "./workspace.mts";

export const OUTPUT_FILE = "src/pages/logsviewer-apdus/apduRegistry.gen.ts";
export const ALLOW_ERRORS_VARIABLE = "APDU_REGISTRY_ALLOW_ERRORS";

export type GeneratorRun = GeneratorReport & { stats: GuardrailStats };

function toDiagnostic(finding: Finding): ApduRegistryDiagnostic {
  return {
    level: "warning",
    code: finding.code,
    origin: finding.origin,
    file: finding.file,
    line: finding.line,
    reason: finding.message,
  };
}

function summarise(registry: ApduRegistry, findings: Finding[], stats: GuardrailStats): string[] {
  const rows = registry.sources.map(source => {
    const version = source.version === undefined ? "" : `@${source.version}`;
    const apps = source.apps.length > 0 ? source.apps.join(", ") : source.layer;
    return `${source.origin}${version} · ${source.commands} commands · ${apps} · ${source.unresolved} unresolved`;
  });
  const errors = findings.filter(finding => finding.level === "error").length;
  return [
    ...rows,
    `${registry.sources.length} sources · kit commands ${stats.commandsWithPairs}/${stats.commands} · legacy sites ${stats.legacyResolved}/${stats.legacySites} · ${errors} errors · ${findings.length - errors} warnings`,
  ];
}

export function runGenerator(options: GeneratorOptions): GeneratorRun {
  const { packageDir, io, env, check } = options;
  const root = findWorkspaceRoot(io, packageDir);
  const yaml = io.readText(posix.join(root, WORKSPACE_FILE)) as string;
  const catalog = readCatalog(yaml);
  const workspacePackages = listWorkspacePackages(io, root, readWorkspaceGlobs(yaml));
  const index = indexInstalledPackages(io, packageDir, root);
  const strict = Boolean(env.CI || env.VERCEL);
  const discovered = discoverKits({
    io,
    root,
    workspacePackages,
    catalog,
    index,
    strict,
    shipsCommands: pkg => shipsCommands(loadPackageSources(io, pkg)),
  });

  const kitPackages = discovered.kits.map(kit => loadPackageSources(io, kit));
  const kitFiles = new Map(kitPackages.flatMap(pkg => [...pkg.files]));
  const kitProgram = createAnalysisProgram(kitFiles, createKitResolver(kitPackages));
  const kits = extractKits({
    program: kitProgram,
    evaluator: createEvaluator(kitProgram),
    packages: kitPackages,
    logFormat: DMK_LOG_FORMAT,
  });

  const {
    origins: legacyOrigins,
    installedHwOrigins,
    staleMappings,
  } = loadLegacyOrigins(io, root, index);
  const legacy = extractLegacy({ io, root, origins: legacyOrigins, installedHwOrigins });
  const generic = readGenericStatuses(io, index, catalog.get("@ledgerhq/hw-transport"));

  const baseInput = {
    kits,
    kitPackages,
    legacy,
    legacyOrigins,
    generic: generic ?? {},
    logFormat: DMK_LOG_FORMAT,
  };
  const draft = assembleRegistry({ ...baseInput, diagnostics: [] });
  const raised = [
    ...discovered.findings,
    ...kits.findings,
    ...legacy.findings,
    ...checkGuardrails({
      kitPackages,
      kits,
      legacy,
      legacyOrigins,
      staleMappings,
      registry: draft,
      generic,
    }),
  ];
  const allowErrors = !strict && env[ALLOW_ERRORS_VARIABLE] === "1";
  const findings = raised.map(finding =>
    allowErrors ? { ...finding, level: "warning" as const } : finding,
  );
  const registry = assembleRegistry({
    ...baseInput,
    diagnostics: findings.filter(finding => finding.level === "warning").map(toDiagnostic),
  });
  const stats = computeStats({ kits, legacy, legacyOrigins });
  const outFile = posix.join(io.realpath(packageDir), OUTPUT_FILE);
  const content = renderRegistryModule(registry);
  const hasErrors = findings.some(finding => finding.level === "error");
  const written = !check && !hasErrors && io.readText(outFile) !== content;
  if (written) io.writeFileAtomic(outFile, content);
  return {
    outFile,
    written,
    registry,
    findings,
    summary: summarise(registry, findings, stats),
    stats,
  };
}
