import { rmSync } from "node:fs";
import {
  applyDefaultTestMetadata,
  resetSuiteDescriptionHtml,
  resetTestDescriptionHtml,
  setDescriptionScope,
} from "@e2e-mobile/utils/AllureUtils";
import { clearDeviceLogs, DeviceVideoRecorder } from "@e2e-mobile/utils/DeviceArtifacts";
import {
  finalizeEnvironmentFile,
  hasBridgeEnvironmentSnapshot,
  prepareStaticEnvironment,
  shouldWriteEnvironmentFile,
} from "@e2e-mobile/utils/EnvironmentFile";
import { captureFailureDiagnostics } from "@e2e-mobile/utils/FailureDiagnostics";
import {
  installStderrCapture,
  resetStderrCapture,
  uninstallStderrCapture,
} from "@e2e-mobile/utils/LoggingUtils";

/**
 * Custom WDIO service (launcher + worker) that owns Allure reporting lifecycle hooks and state:
 * - Launcher: cleans Allure results, tracks spec retries, designates a single worker to capture
 *   run-level bridge environment metadata (retrying on another worker if it exits without saving
 *   a snapshot), keeps static env content in memory, and finalizes `environment.properties`.
 * - Worker: installs stderr capture, manages last-retry video recording and device logs, and
 *   attaches failure diagnostics once per failing test.
 */
export class AllureReportingService {
  private readonly allureDir: string;
  private readonly allureResultsDir: string;

  // Launcher-side state (main process)
  private readonly specAttempts = new Map<string, number>();
  private specFileRetries = 0;
  private staticEnvContent = "";
  private bridgeEnvOwnerCid: string | undefined;

  // Worker-side state (per worker process)
  private readonly recorder = new DeviceVideoRecorder();
  private isLastRetry = false;
  private diagnosticsCapturedForTest = false;

  constructor(options: Record<string, unknown> = {}) {
    this.allureDir = typeof options.allureDir === "string" ? options.allureDir : "artifacts/allure";
    this.allureResultsDir =
      typeof options.allureResultsDir === "string"
        ? options.allureResultsDir
        : `${this.allureDir}/results`;
  }

  // --- Launcher hooks ---

  async onPrepare(
    config: WebdriverIO.Config,
    capabilities: WebdriverIO.Capabilities[],
  ): Promise<void> {
    this.specFileRetries = config.specFileRetries ?? 0;
    rmSync(this.allureDir, { recursive: true, force: true });
    this.staticEnvContent = await prepareStaticEnvironment(capabilities);
  }

  onWorkerStart(cid: string, caps: WebdriverIO.Capabilities, specs: string[]): void {
    // Only record automatically on the final retry when retries are enabled (CI);
    // local runs (`specFileRetries: 0`) stay fast and can opt in via `E2E_FORCE_VIDEO=true`.
    let isLastRetry = false;
    if (this.specFileRetries > 0 && specs.length > 0) {
      const key = specs.join(",");
      const attempt = caps["custom:exclusiveLock"]?.testRuns ?? this.specAttempts.get(key) ?? 0;
      this.specAttempts.set(key, attempt + 1);
      isLastRetry = attempt >= this.specFileRetries;
    }

    const captureBridgeEnv =
      shouldWriteEnvironmentFile() &&
      !this.bridgeEnvOwnerCid &&
      !hasBridgeEnvironmentSnapshot(this.allureDir);
    if (captureBridgeEnv) {
      this.bridgeEnvOwnerCid = cid;
    }

    caps["custom:data"] = {
      ...caps["custom:data"],
      isLastRetry,
      captureBridgeEnv,
    };
  }

  onWorkerEnd(cid: string): void {
    if (this.bridgeEnvOwnerCid === cid && !hasBridgeEnvironmentSnapshot(this.allureDir)) {
      this.bridgeEnvOwnerCid = undefined;
    }
  }

  async onComplete(): Promise<void> {
    await finalizeEnvironmentFile(this.staticEnvContent, this.allureDir, this.allureResultsDir);
  }

  // --- Worker hooks ---

  beforeSession(_config: WebdriverIO.Config, capabilities: WebdriverIO.Capabilities): void {
    this.isLastRetry = Boolean(capabilities["custom:data"]?.isLastRetry);
    installStderrCapture();
  }

  beforeSuite(): void {
    resetSuiteDescriptionHtml();
  }

  async beforeHook(test: { title?: string }, _context: unknown, hookName?: string): Promise<void> {
    const isBeforeAll = hookName === "before" || Boolean(test?.title?.startsWith('"before all"'));
    const isBeforeEach =
      hookName === "beforeEach" || Boolean(test?.title?.startsWith('"before each"'));
    if (!isBeforeAll && !isBeforeEach) return;

    if (isBeforeAll) {
      setDescriptionScope("suite");
    } else {
      resetTestDescriptionHtml();
      setDescriptionScope("test");
    }

    this.diagnosticsCapturedForTest = false;
    await this.recorder.startIfEnabled(this.isLastRetry);
  }

  async beforeTest(test: { file?: string }): Promise<void> {
    this.diagnosticsCapturedForTest = false;
    resetStderrCapture();
    await applyDefaultTestMetadata(test.file);
    await clearDeviceLogs();
    await this.recorder.startIfEnabled(this.isLastRetry);
  }

  async afterHook(_test: unknown, _context: unknown, result: { passed: boolean }): Promise<void> {
    if (!result.passed) {
      await this.recorder.stop(true);
      await this.captureDiagnosticsOnce();
    }
  }

  async afterTest(_test: unknown, _context: unknown, result: { passed: boolean }): Promise<void> {
    await this.recorder.stop(!result.passed);
    if (!result.passed) {
      await this.captureDiagnosticsOnce();
    }
    resetTestDescriptionHtml();
  }

  afterSuite(): void {
    resetSuiteDescriptionHtml();
  }

  async afterSession(): Promise<void> {
    await this.recorder.stop(false);
    uninstallStderrCapture();
  }

  private async captureDiagnosticsOnce(): Promise<void> {
    if (this.diagnosticsCapturedForTest) return;
    this.diagnosticsCapturedForTest = true;
    await captureFailureDiagnostics();
  }
}
