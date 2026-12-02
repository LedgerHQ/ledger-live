import { posix } from "node:path";
import { runGenerator } from "./generate.mts";
import type { Finding, Io } from "./types.mts";

export type CliOutput = { log(line: string): void; error(line: string): void };

export function formatFinding(finding: Finding): string {
  const location = finding.file === "" ? finding.origin : `${finding.file}:${finding.line}`;
  return `[${finding.level}] ${finding.code} ${location} ${finding.message}`;
}

export function runCli(
  argv: readonly string[],
  env: Record<string, string | undefined>,
  cwd: string,
  io: Io,
  out: CliOutput,
): number {
  const flags = new Set(argv);
  const report = runGenerator({ packageDir: cwd, io, env, check: flags.has("--check") });
  for (const line of report.summary) out.log(line);
  const verbose = flags.has("--verbose");
  for (const finding of report.findings) {
    if (finding.level === "error") out.error(formatFinding(finding));
    else if (verbose) out.log(formatFinding(finding));
  }
  const target = posix.relative(io.realpath(cwd), report.outFile);
  out.log(report.written ? `wrote ${target}` : `${target} not written`);
  return report.findings.some(finding => finding.level === "error") ? 1 : 0;
}
