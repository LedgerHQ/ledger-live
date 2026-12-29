import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import logger from "@wdio/logger";
import { sanitizeError } from "@ledgerhq/live-e2e-shared";
import { releaseOrphanedSpeculos } from "@e2e-mobile/utils/SpeculosTrackingFile";

const watchdogLogger = logger("Stall Watchdog");

const STALL_MS = 90_000;
const BEAT_MS = 1_000;
const REPORT_DIR = path.resolve("artifacts");
const REPORT_PREFIX = "stall-watchdog-";
const THREAD_PATH = path.join(__dirname, "..", "utils", "stallWatchdog.thread.cjs");
const SESSION_DELETE_MS = 10_000;
const NO_FRAMES = "no JS frames (blocked in native code)";

type WatchdogState = {
  spec: string;
  phase: string;
  sessionUrl?: string;
  testTitle?: string;
  testFullName?: string;
};

type StallReport = WatchdogState & {
  at: string;
  cid: string;
  staleSeconds: number;
  stack: string[];
};

type PendingStall = { report: StallReport; retried: boolean };

type TestInfo = { title: string; fullTitle?: unknown; file?: string };

type AllureLabel = { name: string; value: string };

type AllureResult = {
  name?: string;
  fullName?: string;
  historyId?: string;
  testCaseId?: string;
  labels?: AllureLabel[];
  links?: unknown[];
  stop?: number;
};

const reportPathFor = (cid: string) => path.join(REPORT_DIR, `${REPORT_PREFIX}${cid}.json`);

const toLocalPath = (spec: string) => (spec.startsWith("file://") ? fileURLToPath(spec) : spec);

const relativeSpec = (spec: string) =>
  path.relative(process.cwd(), toLocalPath(spec)).split(path.sep).join("/");

function isWatchEnabled(): boolean {
  const setting = process.env.E2E_STALL_WATCHDOG;
  if (setting === "0") return false;
  return Boolean(process.env.CI) || setting === "1";
}

function readStallReport(cid: string): StallReport | undefined {
  const reportPath = reportPathFor(cid);
  if (!existsSync(reportPath)) return undefined;
  try {
    return JSON.parse(readFileSync(reportPath, "utf8"));
  } catch (error) {
    watchdogLogger.warn(`Unreadable stall report ${reportPath}: ${sanitizeError(error)}`);
    return undefined;
  } finally {
    try {
      rmSync(reportPath, { force: true });
    } catch (error) {
      watchdogLogger.warn(`Could not delete stall report ${reportPath}: ${sanitizeError(error)}`);
    }
  }
}

// Same encoding as @actions/core's escapeData.
const escapeWorkflowCommandData = (text: string) =>
  text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

/** Printed by the launcher: WDIO prefixes worker output with its cid, which hides a workflow command. */
function annotateStall(report: StallReport, retried: boolean): void {
  const where = report.stack.length ? report.stack.slice(0, 3).join(" <- ") : NO_FRAMES;
  const annotation =
    `[stall-watchdog] ${path.basename(report.spec)} stalled: event loop frozen for ` +
    `${report.staleSeconds}s (phase "${report.phase}", worker ${report.cid}) at ${where}. ` +
    (retried ? "Killed the worker so WDIO retries the spec." : "Killed the worker, no retry left.");
  process.stdout.write(`::error::${escapeWorkflowCommandData(annotation)}\n`);
}

/** Appium keeps a killed worker's session, which would hold the device's ports for the retry. */
async function deleteOrphanedSession(sessionUrl: string | undefined): Promise<void> {
  if (!sessionUrl) return;
  try {
    const response = await fetch(sessionUrl, {
      method: "DELETE",
      signal: AbortSignal.timeout(SESSION_DELETE_MS),
    });
    if (!response.ok && response.status !== 404) {
      watchdogLogger.warn(`Could not delete the orphaned Appium session: HTTP ${response.status}`);
    }
  } catch (error) {
    watchdogLogger.warn(`Could not delete the orphaned Appium session: ${sanitizeError(error)}`);
  }
}

/** The retry's result of the stalled test, whose ids and labels the stall result reuses. */
type FindRetryResultOptions = {
  resultsDir: string;
  spec: string;
  testTitle: string;
  stalledAt: number;
};

function findRetryResult({
  resultsDir,
  spec,
  testTitle,
  stalledAt,
}: FindRetryResultOptions): AllureResult | undefined {
  if (!existsSync(resultsDir)) return undefined;
  const candidates = readdirSync(resultsDir)
    .filter(file => file.endsWith("-result.json"))
    .flatMap((file): AllureResult[] => {
      try {
        return [JSON.parse(readFileSync(path.join(resultsDir, file), "utf8"))];
      } catch {
        return [];
      }
    })
    .filter(
      result =>
        result.name === testTitle &&
        result.fullName?.startsWith(`${spec}#`) &&
        (result.stop ?? 0) > stalledAt,
    );
  return candidates.reduce<AllureResult | undefined>(
    (latest, result) => ((result.stop ?? 0) > (latest?.stop ?? -1) ? result : latest),
    undefined,
  );
}

function writeStallResult({ report, retried }: PendingStall, resultsDir: string): void {
  const spec = relativeSpec(report.spec);
  const stop = Date.parse(report.at);
  const retryResult =
    retried && report.testTitle
      ? findRetryResult({ resultsDir, spec, testTitle: report.testTitle, stalledAt: stop })
      : undefined;
  const fullName = retryResult?.fullName ?? report.testFullName ?? `${spec}#stall-watchdog`;
  const fallbackId = createHash("sha256").update(fullName).digest("hex");
  const outcome = retried
    ? "so the worker was killed and WDIO retried the spec"
    : "so the worker was killed with no retry left";

  const result = {
    uuid: randomUUID(),
    historyId: retryResult?.historyId ?? fallbackId,
    testCaseId: retryResult?.testCaseId ?? fallbackId,
    fullName,
    name: report.testTitle ?? `Stall watchdog: ${path.basename(spec)}`,
    status: "broken",
    stage: "finished",
    statusDetails: {
      message: `Stall watchdog: event loop frozen for ${report.staleSeconds}s during "${report.phase}", ${outcome}.`,
      trace: report.stack.length ? report.stack.join("\n") : NO_FRAMES,
    },
    labels: [
      ...(retryResult?.labels ?? []).filter(label => label.name !== "host"),
      { name: "tag", value: "stall-watchdog" },
      ...(process.env.RUNNER_NAME ? [{ name: "host", value: process.env.RUNNER_NAME }] : []),
    ],
    links: retryResult?.links ?? [],
    parameters: [],
    steps: [],
    attachments: [],
    start: stop - report.staleSeconds * 1000,
    stop,
  };

  mkdirSync(resultsDir, { recursive: true });
  writeFileSync(path.join(resultsDir, `${result.uuid}-result.json`), JSON.stringify(result));
}

const pendingStalls: PendingStall[] = [];
const handledReports = new Set<string>();

/**
 * Launcher side, awaited by the platform configs' `onWorkerEnd` before the device goes back to
 * the pool: a killed worker's Appium session and Speculos would otherwise reach the next worker.
 */
type StalledWorkerEnd = { cid: string; exitCode: number; retries: number };

export async function cleanUpStalledWorker({
  cid,
  exitCode,
  retries,
}: StalledWorkerEnd): Promise<void> {
  if (exitCode === 0) return;
  const report = readStallReport(cid);
  if (!report) return;
  const reportKey = `${report.cid}@${report.at}`;
  if (handledReports.has(reportKey)) return;
  handledReports.add(reportKey);
  const retried = retries > 0;
  annotateStall(report, retried);
  pendingStalls.push({ report, retried });
  await Promise.all([deleteOrphanedSession(report.sessionUrl), releaseOrphanedSpeculos()]);
}

/**
 * Kills a WDIO worker whose event loop froze, so the spec fails and is retried instead of holding
 * the shard until the CI job times out. See docs/stall-watchdog.md.
 * - Worker: arms a watchdog thread and beats with the current spec and phase.
 * - Launcher: once every retry has run, writes a broken Allure result for each stalled test that
 *   `cleanUpStalledWorker` recorded.
 */
export class StallWatchdogService {
  private readonly allureResultsDir: string;

  // Worker-side state (per worker process)
  private readonly state: WatchdogState = { spec: "<unknown spec>", phase: "idle" };
  private watchdog: Worker | undefined;

  constructor(options: Record<string, unknown> = {}) {
    this.allureResultsDir =
      typeof options.allureResultsDir === "string"
        ? options.allureResultsDir
        : "artifacts/allure/results";
  }

  // --- Launcher hooks ---

  onPrepare(): void {
    if (!existsSync(REPORT_DIR)) return;
    for (const file of readdirSync(REPORT_DIR)) {
      if (file.startsWith(REPORT_PREFIX)) rmSync(path.join(REPORT_DIR, file), { force: true });
    }
  }

  onComplete(): void {
    for (const stall of pendingStalls) {
      try {
        writeStallResult(stall, this.allureResultsDir);
      } catch (error) {
        watchdogLogger.warn(`Could not write the stall result: ${sanitizeError(error)}`);
      }
    }
  }

  // --- Worker hooks ---

  beforeSession(
    _config: WebdriverIO.Config,
    _capabilities: WebdriverIO.Capabilities,
    specs: string[],
    cid: string,
  ): void {
    const isForkedWorker = typeof process.send === "function";
    if (this.watchdog || !isForkedWorker || !isWatchEnabled()) return;

    if (specs[0]) this.state.spec = toLocalPath(specs[0]);
    this.state.phase = "session setup";
    try {
      const watchdog = new Worker(THREAD_PATH, {
        workerData: { stallMs: STALL_MS, reportPath: reportPathFor(cid), cid },
      });
      watchdog.on("error", error => this.disable(`watchdog thread failed (${error})`));
      watchdog.unref();
      this.watchdog = watchdog;
      this.beat();
      setInterval(() => this.beat(), BEAT_MS).unref();
    } catch (error) {
      this.disable(`${sanitizeError(error)}`);
    }
  }

  before(
    _capabilities: WebdriverIO.Capabilities,
    _specs: string[],
    browser: WebdriverIO.Browser,
  ): void {
    const { protocol = "http", hostname, port, path: basePath = "" } = browser.options;
    if (!hostname || !port || !browser.sessionId) return;
    const base = basePath.replace(/\/$/, "");
    this.setState({
      sessionUrl: `${protocol}://${hostname}:${port}${base}/session/${browser.sessionId}`,
    });
  }

  beforeHook(hook: { title?: string }, context?: { currentTest?: TestInfo }): void {
    const isPerTestHook = /^"(before|after) each" hook/.test(hook?.title ?? "");
    const test = isPerTestHook ? context?.currentTest : undefined;
    this.setState({
      phase: hook?.title || "hook",
      testTitle: test?.title,
      testFullName: test ? this.fullNameOf(test) : undefined,
    });
  }

  beforeTest(test: TestInfo): void {
    this.setState({
      phase: `test: ${test.title}`,
      testTitle: test.title,
      testFullName: this.fullNameOf(test),
    });
  }

  afterTest(test: { title: string }): void {
    this.setState({ phase: `done: ${test.title}` });
  }

  after(): void {
    this.setState({ phase: "spec teardown", testTitle: undefined, testFullName: undefined });
  }

  afterSession(): void {
    this.setState({ phase: "session teardown" });
  }

  private fullNameOf(test: TestInfo): string {
    const title = typeof test.fullTitle === "string" ? test.fullTitle : test.title;
    return `${relativeSpec(test.file ?? this.state.spec)}#${title}`;
  }

  private setState(next: Partial<WatchdogState>): void {
    Object.assign(this.state, next);
    this.beat();
  }

  private beat(): void {
    this.watchdog?.postMessage(this.state);
  }

  private disable(reason: string): void {
    this.watchdog = undefined;
    watchdogLogger.warn(`[stall-watchdog] disabled: ${reason}`);
  }
}
