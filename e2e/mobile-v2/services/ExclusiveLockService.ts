import path from "node:path";
import { fileURLToPath } from "node:url";
import { SevereServiceError } from "webdriverio";
import { LOCK_DEFERRAL_PASSES } from "@ledgerhq/live-e2e-shared/exclusiveLock/deferralPasses";
import {
  gateSpecOnceLoaded,
  lockSpecBeforeItLoads,
  releaseSpecLock,
} from "@e2e-mobile/utils/ExclusiveLock";
import {
  clearLockAttemptReports,
  recordFinishedLockAttempt,
  takeLockAttemptReport,
  type DeclaredLockKeys,
  type LockAttemptPlan,
} from "@e2e-mobile/utils/ExclusiveLockAttempts";

type SpecLockHistory = {
  readonly name: string;
  keys?: DeclaredLockKeys;
  discoveries: number;
  deferrals: number;
  testRuns: number;
  lastRunFailed: boolean;
};

const RUNNING_LAUNCHER = Symbol.for("@ledgerhq/e2e-mobile-v2/runningWdioLauncher");
const CAPTURES_LAUNCHER = Symbol.for("@ledgerhq/e2e-mobile-v2/capturesWdioLauncher");

/** Imported dynamically to patch the ESM `Launcher` the CLI runs, not the CJS entry's copy. */
async function captureRunningLauncher(): Promise<void> {
  const { Launcher } = await import("@wdio/cli");
  const prototype: unknown = Launcher.prototype;
  if (typeof prototype !== "object" || prototype === null) return;
  const startInstance: unknown = Reflect.get(prototype, "_startInstance");
  if (typeof startInstance !== "function" || Reflect.get(startInstance, CAPTURES_LAUNCHER)) return;
  const originalStartInstance: Function = startInstance;
  const capturingStartInstance = function (this: unknown, ...args: unknown[]): unknown {
    Reflect.set(globalThis, RUNNING_LAUNCHER, this);
    return Reflect.apply(originalStartInstance, this, args);
  };
  Reflect.set(capturingStartInstance, CAPTURES_LAUNCHER, true);
  Reflect.set(prototype, "_startInstance", capturingStartInstance);
}

/** The launcher's queues, one per capability, as @wdio/cli 10.2 keeps them in `_schedule`. */
function launcherQueues(): unknown[][] | undefined {
  const launcher: unknown = Reflect.get(globalThis, RUNNING_LAUNCHER);
  if (typeof launcher !== "object" || launcher === null) return undefined;
  const schedule: unknown = Reflect.get(launcher, "_schedule");
  if (!Array.isArray(schedule)) return undefined;
  const queues: unknown[][] = [];
  for (const entry of schedule) {
    const specs: unknown = typeof entry === "object" && entry ? Reflect.get(entry, "specs") : null;
    if (!Array.isArray(specs)) return undefined;
    queues.push(specs);
  }
  return queues;
}

const queueOfWorker = (cid: string) => launcherQueues()?.[Number.parseInt(cid, 10)];

const specName = (specs: readonly string[]) =>
  specs
    .map(spec => path.basename(spec.startsWith("file://") ? fileURLToPath(spec) : spec))
    .join(", ");

/** Locks what specs declare before their app starts, and defers busy ones: e2e/docs/exclusive-lock.md#deferral-passes */
export class ExclusiveLockService {
  private readonly histories = new Map<string, SpecLockHistory>();
  private warnedQueueOutOfReach = false;
  private readonly specsMaybeNotRun: string[] = [];

  // --- Launcher hooks ---

  async onPrepare(): Promise<void> {
    clearLockAttemptReports();
    await captureRunningLauncher();
  }

  onWorkerStart(cid: string, caps: WebdriverIO.Capabilities, specs: string[]): void {
    const history = this.history(specs);
    const canRequeue = queueOfWorker(cid) !== undefined;
    if (!canRequeue && !this.warnedQueueOutOfReach) {
      this.warnedQueueOutOfReach = true;
      console.warn(
        "[exclusiveLock] WDIO's spec queue is out of reach, so specs that declare locks lock them once the app has started and never defer: check @wdio/cli's Launcher._startInstance and _schedule",
      );
    }
    const othersQueued = launcherQueues()?.some(queue => queue.length > 0) ?? false;
    const isRetry = history.testRuns > 0 || history.lastRunFailed;
    const plan: LockAttemptPlan = {
      keys: history.keys,
      canRequeue,
      mayDefer: canRequeue && othersQueued && !isRetry && history.deferrals < LOCK_DEFERRAL_PASSES,
      testRuns: history.testRuns,
    };
    caps["custom:exclusiveLock"] = plan;
  }

  onWorkerEnd(cid: string, exitCode: number, specs: string[], retries: number): void {
    const takenReport = takeLockAttemptReport(cid);
    const report = takenReport === "unreadable" ? undefined : takenReport;
    recordFinishedLockAttempt(cid, report);
    const history = this.history(specs);
    if (takenReport === "unreadable" && exitCode === 0) {
      this.specsMaybeNotRun.push(`${history.name} (unreadable lock attempt report)`);
    }
    if (report?.outcome === "discovered" || report?.outcome === "deferred") {
      history.keys = report.keys;
      const deferred = report.outcome === "deferred";
      if (deferred) history.deferrals += 1;
      else history.discoveries += 1;
      history.lastRunFailed = exitCode !== 0;
      // A non-zero exit is a real failure: WDIO already queued its retry or failed the run.
      if (exitCode === 0) {
        this.requeue(cid, { files: specs, retries, rid: cid }, deferred ? "end" : "front");
      }
      return;
    }
    history.testRuns += 1;
    history.lastRunFailed = exitCode !== 0;
  }

  onComplete(): void {
    this.warnAboutAttemptsThatRanNoTest();
    if (this.specsMaybeNotRun.length > 0) {
      throw new SevereServiceError(
        `[exclusiveLock] spec file(s) that may have run no test: ${this.specsMaybeNotRun.join(", ")}`,
      );
    }
  }

  // --- Worker hooks ---

  async beforeSession(
    config: WebdriverIO.Config,
    capabilities: WebdriverIO.Capabilities,
    specs: string[],
    cid: string,
  ): Promise<void> {
    await lockSpecBeforeItLoads(capabilities, specs, cid);
    gateSpecOnceLoaded(config, capabilities);
  }

  async after(): Promise<void> {
    await releaseSpecLock();
  }

  async afterSession(): Promise<void> {
    await releaseSpecLock();
  }

  private warnAboutAttemptsThatRanNoTest(): void {
    const histories = [...this.histories.values()];
    const discoveries = histories.reduce((count, history) => count + history.discoveries, 0);
    const deferred = histories.filter(history => history.deferrals > 0);
    const deferrals = deferred.reduce((count, history) => count + history.deferrals, 0);
    if (discoveries + deferrals === 0) return;
    const deferredSpecs = deferred.map(history => `${history.name} (${history.deferrals}x)`);
    console.warn(
      [
        `[exclusiveLock] ${discoveries} spec(s) loaded once to learn their lock keys.`,
        deferred.length > 0
          ? `${deferred.length} spec(s) moved to the end of the queue while their locks were busy: ${deferredSpecs.join(", ")}.`
          : "",
        `WDIO counts these ${discoveries + deferrals} attempt(s), which ran no test, as skipped spec files.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  private history(specs: readonly string[]): SpecLockHistory {
    const key = specs.join(",");
    const existing = this.histories.get(key);
    if (existing) return existing;
    const created: SpecLockHistory = {
      name: specName(specs),
      discoveries: 0,
      deferrals: 0,
      testRuns: 0,
      lastRunFailed: false,
    };
    this.histories.set(key, created);
    return created;
  }

  private requeue(
    cid: string,
    queued: { files: string[]; retries: number; rid: string },
    position: "front" | "end",
  ): void {
    const queue = queueOfWorker(cid);
    if (!queue) {
      this.specsMaybeNotRun.push(`${specName(queued.files)} (could not be queued again)`);
      return;
    }
    if (position === "front") queue.unshift(queued);
    else queue.push(queued);
  }
}
