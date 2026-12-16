import { rmSync } from "node:fs";
import { applyDefaultTestMetadata } from "@e2e-mobile/utils/AllureUtils";
import { clearDeviceLogs, DeviceVideoRecorder } from "@e2e-mobile/utils/DeviceArtifacts";
import {
  captureBridgeEnvironment,
  finalizeEnvironmentFile,
  prepareEnvironmentFile,
  shouldWriteEnvironmentFile,
} from "@e2e-mobile/utils/EnvironmentFile";
import { captureFailureDiagnostics } from "@e2e-mobile/utils/FailureDiagnostics";
import { resetLastMergedFeatureFlags } from "@e2e-mobile/utils/InitialisationManager";
import {
  installStderrCapture,
  resetStderrCapture,
  uninstallStderrCapture,
} from "@e2e-mobile/utils/LoggingUtils";

const ALLURE_DIR = "artifacts/allure";

/**
 * Custom WDIO service (launcher + worker) that owns Allure reporting lifecycle hooks and state:
 * - Launcher: cleans Allure results, tracks spec retries, designates a single worker to capture
 *   run-level bridge environment metadata, and finalizes `environment.properties`.
 * - Worker: installs stderr capture, captures pre-spec bridge env/flags, manages last-retry video
 *   recording and device logs, and attaches failure diagnostics once per failing test.
 */
export class AllureReportingService {
  // Launcher-side state (main process)
  private readonly specAttempts = new Map<string, number>();
  private specFileRetries = 0;
  private bridgeEnvOwnerAssigned = false;

  // Worker-side state (per worker process)
  private readonly recorder = new DeviceVideoRecorder();
  private isLastRetry = false;
  private captureBridgeEnv = false;
  private diagnosticsCapturedForTest = false;

  // --- Launcher hooks ---

  async onPrepare(
    config: WebdriverIO.Config,
    capabilities: WebdriverIO.Capabilities[],
  ): Promise<void> {
    this.specFileRetries = config.specFileRetries ?? 0;
    rmSync(ALLURE_DIR, { recursive: true, force: true });
    await prepareEnvironmentFile(capabilities);
  }

  onWorkerStart(_cid: string, caps: WebdriverIO.Capabilities, specs: string[]): void {
    let isLastRetry = false;
    if (this.specFileRetries > 0 && specs.length > 0) {
      const key = specs.join(",");
      const attempt = this.specAttempts.get(key) ?? 0;
      this.specAttempts.set(key, attempt + 1);
      isLastRetry = attempt >= this.specFileRetries;
    }

    const captureBridgeEnv = shouldWriteEnvironmentFile() && !this.bridgeEnvOwnerAssigned;
    if (captureBridgeEnv) {
      this.bridgeEnvOwnerAssigned = true;
    }

    caps["custom:data"] = { isLastRetry, captureBridgeEnv };
  }

  async onComplete(): Promise<void> {
    await finalizeEnvironmentFile();
  }

  // --- Worker hooks ---

  beforeSession(_config: WebdriverIO.Config, capabilities: WebdriverIO.Capabilities): void {
    const customData = capabilities["custom:data"];
    this.isLastRetry = Boolean(customData?.isLastRetry);
    this.captureBridgeEnv = Boolean(customData?.captureBridgeEnv);
    installStderrCapture();
  }

  async before(): Promise<void> {
    if (this.captureBridgeEnv) {
      this.captureBridgeEnv = false;
      await captureBridgeEnvironment();
    }
  }

  async beforeTest(test: { file?: string }): Promise<void> {
    this.diagnosticsCapturedForTest = false;
    resetStderrCapture();
    resetLastMergedFeatureFlags();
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
  }

  afterSession(): void {
    uninstallStderrCapture();
  }

  private async captureDiagnosticsOnce(): Promise<void> {
    if (this.diagnosticsCapturedForTest) return;
    this.diagnosticsCapturedForTest = true;
    await captureFailureDiagnostics();
  }
}
