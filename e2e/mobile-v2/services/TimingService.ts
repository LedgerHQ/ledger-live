import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { finishedLockAttempt, ranNoTests } from "@e2e-mobile/utils/ExclusiveLockAttempts";

export type SpecTiming = {
  duration: number;
};

export type MochaTimingReport = {
  testResults: Record<string, SpecTiming>;
};

export type TimingServiceOptions = {
  outputPath?: string;
  [key: string]: unknown;
};

const DEFAULT_OUTPUT_PATH = "artifacts/e2e-spec-timings.json";

export class TimingService {
  private readonly outputPath: string;
  private readonly startTimes = new Map<string, number>();
  private readonly timings: Record<string, SpecTiming> = {};

  constructor(options: TimingServiceOptions = {}) {
    this.outputPath = options.outputPath || DEFAULT_OUTPUT_PATH;
  }

  onPrepare(): void {
    rmSync(this.outputPath, { force: true });
  }

  onWorkerStart(cid: string): void {
    this.startTimes.set(cid, Date.now());
  }

  onWorkerEnd(cid: string, _exitCode: number, specs: string[]): void {
    const startTime = this.startTimes.get(cid);
    this.startTimes.delete(cid);
    const lockAttempt = finishedLockAttempt(cid);
    if (startTime === undefined || specs.length === 0 || ranNoTests(lockAttempt)) {
      return;
    }

    const lockWaitMs = lockAttempt?.outcome === "ran" ? lockAttempt.waitedMs : 0;
    const duration = Math.max(0, Date.now() - startTime - lockWaitMs);
    for (const spec of specs) {
      const specPath = spec.startsWith("file://") ? fileURLToPath(spec) : spec;
      const specName = path.basename(specPath, ".spec.ts");
      this.timings[specName] = { duration };
    }
  }

  onComplete(): void {
    const report: MochaTimingReport = { testResults: { ...this.timings } };
    mkdirSync(path.dirname(this.outputPath), { recursive: true });
    writeFileSync(this.outputPath, JSON.stringify(report, null, 2));
  }
}
