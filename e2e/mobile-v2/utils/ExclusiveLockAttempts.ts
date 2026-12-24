import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ATTEMPTS_DIR = "artifacts/exclusive-lock-attempts";

/** Lock keys of what a spec declares, grouped by how they are locked and released. */
export type DeclaredLockKeys = {
  readonly appAccounts: readonly string[];
  readonly cliAccounts: readonly string[];
  readonly resources: readonly string[];
};

/**
 * How a worker's attempt at a spec ended, for its exclusive lock. `discovered` and `deferred`
 * attempts start no session and run no test, so the launcher queues the spec again.
 */
export type LockAttemptReport =
  | { readonly outcome: "discovered"; readonly keys: DeclaredLockKeys }
  | { readonly outcome: "deferred"; readonly keys: DeclaredLockKeys }
  | { readonly outcome: "ran"; readonly waitedMs: number };

/** What the launcher tells a worker about its spec before the worker starts. */
export type LockAttemptPlan = {
  /** Known once an earlier attempt of the spec reported them. */
  readonly keys?: DeclaredLockKeys;
  /** The launcher can queue the spec again, so the worker may stop before the app starts. */
  readonly canRequeue: boolean;
  /** Skip the spec when its keys are busy, instead of waiting for them. */
  readonly mayDefer: boolean;
  /** Earlier attempts of the spec that ran its tests, i.e. WDIO retries. */
  readonly testRuns: number;
};

const reportPath = (cid: string) => path.join(ATTEMPTS_DIR, `${cid}.json`);

export function writeLockAttemptReport(cid: string, report: LockAttemptReport): void {
  mkdirSync(ATTEMPTS_DIR, { recursive: true });
  writeFileSync(reportPath(cid), JSON.stringify(report));
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === "string");

const isDeclaredLockKeys = (value: unknown): value is DeclaredLockKeys =>
  typeof value === "object" &&
  value !== null &&
  isStringArray(Reflect.get(value, "appAccounts")) &&
  isStringArray(Reflect.get(value, "cliAccounts")) &&
  isStringArray(Reflect.get(value, "resources"));

function parseLockAttemptReport(value: unknown): LockAttemptReport | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const outcome: unknown = Reflect.get(value, "outcome");
  const keys: unknown = Reflect.get(value, "keys");
  const waitedMs: unknown = Reflect.get(value, "waitedMs");
  if ((outcome === "discovered" || outcome === "deferred") && isDeclaredLockKeys(keys)) {
    return { outcome, keys };
  }
  if (outcome === "ran" && typeof waitedMs === "number") return { outcome, waitedMs };
  return undefined;
}

/** Reads and removes the report of the worker `cid`, which exits before the launcher reads it. */
export function takeLockAttemptReport(cid: string): LockAttemptReport | undefined {
  const file = reportPath(cid);
  let content: string;
  try {
    content = readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
  rmSync(file, { force: true });
  try {
    return parseLockAttemptReport(JSON.parse(content));
  } catch {
    return undefined;
  }
}

export function clearLockAttemptReports(): void {
  rmSync(ATTEMPTS_DIR, { recursive: true, force: true });
}

const finishedAttempts = new Map<string, LockAttemptReport | undefined>();

/** Launcher side: keeps the report of the worker that just ended for the services after it. */
export function recordFinishedLockAttempt(cid: string, report: LockAttemptReport | undefined) {
  finishedAttempts.set(cid, report);
}

export function finishedLockAttempt(cid: string): LockAttemptReport | undefined {
  return finishedAttempts.get(cid);
}

export const ranNoTests = (report: LockAttemptReport | undefined): boolean =>
  report?.outcome === "discovered" || report?.outcome === "deferred";
