import "@shared/env";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import {
  cleanupAllSpeculos,
  attachSpeculinhoLogsToAllure,
  takeSpeculosScreenshot,
} from "@e2e/utils/speculosUtils";
import {
  attachTestExecutionConsoleToAllure,
  attachFailureLogsToAllure,
  attachSpeculosStartupErrorToAllure,
  resetStderrCaptureForCurrentTest,
  installConsoleCapture,
  uninstallConsoleCapture,
} from "@e2e/utils/loggingUtils";
import { allure } from "jest-allure2-reporter/api";
import type { OptionalFeatureMap } from "@shared/feature-flags";
import { BRIDGE_RESPONSE_TIMEOUT, getLogs } from "@e2e/bridge/server";
import { Circus } from "@jest/types";
import {
  logMemoryUsage,
  takeAppScreenshot,
  captureNativeViewHierarchy,
  setupEnvironment,
} from "@e2e/helpers/commonHelpers";
import { config as detoxConfig, session as detoxSession } from "detox/internals";
import { Subject } from "rxjs";
import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";
import { isExclusiveLockDeferralPass } from "@ledgerhq/live-e2e-shared/exclusiveLock/deferralPasses";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Delegate } from "@ledgerhq/live-e2e-shared/models/Delegate";
import { Account, TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Transaction } from "@ledgerhq/live-e2e-shared/models/Transaction";
import { Fee } from "@ledgerhq/live-e2e-shared/enum/Fee";
import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { Swap } from "@ledgerhq/live-e2e-shared/models/Swap";
import { CLI } from "@e2e/utils/cliUtils";
import * as cliCommandsUtils from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { shareViewKeyCommand } from "@ledgerhq/live-e2e-shared/families/aleo";
import { isHardTimeout, isUnansweredDetoxRequestError } from "@e2e/helpers/elements/hardTimeout";
import { attachAppThreadStacks, saveSimulatorDiagnostics } from "@e2e/helpers/threadStacks";
import { attachWebKitProcessEvents } from "@e2e/helpers/webkitProcessLog";
import expect from "expect";
import { Application } from "@e2e/page/index";

import DetoxEnvironment from "detox/runners/jest/testEnvironment";
import { withTimeout } from "@e2e/utils/withTimeout";
import { armWorkerWatchdog, setWatchdogState, watchdogPhase } from "@e2e/helpers/workerWatchdog";
import {
  LOCK_DEFERRALS_DIR,
  EXCLUSIVE_LOCK_WAITS_DIR,
  deferralMarkerName,
  SPEC_EXCLUSIVE_LOCK,
  type SpecExclusiveLock,
} from "@e2e/utils/lockDeferrals";

import type { ServerData } from "@ledgerhq/live-e2e-shared/bridge/types";

const FAST_DIAGNOSTIC_TIMEOUT_MS = 5_000;
const SLOW_DIAGNOSTIC_TIMEOUT_MS = 15_000;
const THREAD_STACKS_TIMEOUT_MS = 60_000;
// Outlasts the 30 s WebKit log query.
const WEBKIT_PROCESS_EVENTS_TIMEOUT_MS = 35_000;
// Outlasts the slowest of its parallel steps, the 45 s simulator log query.
const SIMULATOR_DIAGNOSTICS_TIMEOUT_MS = 75_000;
// getLogs is already capped by the bridge's own response timeout; this outer bound is
// defense-in-depth for a wedged worker where that inner timer is starved, so it must stay larger.
const GET_LOGS_TIMEOUT_MS = BRIDGE_RESPONSE_TIMEOUT + 2_000;

// Set by the patched Detox retry (patches/detox@20.51.3.patch) to the exact full names of the
// tests that failed in the previous attempt.
const retryTestNames = process.env.E2E_RETRY_TEST_NAMES
  ? new Set<string>(JSON.parse(process.env.E2E_RETRY_TEST_NAMES))
  : undefined;

// Unlike E2E_RETRY_TEST_NAMES, also set when Detox retries whole files.
const isDetoxRetry = () => (detoxSession.testSessionIndex ?? 0) > 0;

/**
 * Mark every test that is not in `names` (so passed in the previous attempt) as skipped.
 * Skipped tests write no Allure result, so the previous attempt's verdict remains.
 *
 * A block that keeps nothing is skipped as a block: jest-circus gates beforeAll/afterAll on the
 * block's own mode, so marking only its tests still runs every unrelated block's setup.
 */
const skipToRetrySet = (
  block: Circus.DescribeBlock,
  names: Set<string>,
  path: string[] = [],
): number => {
  let kept = 0;
  for (const child of block.children) {
    if (child.type === "describeBlock") {
      const keptInBlock = skipToRetrySet(child, names, [...path, child.name]);
      if (keptInBlock === 0) child.mode = "skip";
      kept += keptInBlock;
      // Mirrors jest-circus getTestID: the names path minus the root block, space-joined.
    } else if (names.has([...path, child.name].join(" "))) {
      kept++;
    } else {
      child.mode = "skip";
    }
  }
  return kept;
};

const JEST_TIMEOUT_PATTERN = /Exceeded timeout of .+ for a (test|hook)/;
const JEST_HOOK_TIMEOUT_PATTERN = /Exceeded timeout of .+ for a hook/;

const failureMessage = (failure: unknown): string =>
  failure instanceof Error ? failure.message : String(failure);

const isJestTimeout = (failure: unknown) => JEST_TIMEOUT_PATTERN.test(failureMessage(failure));

const isJestHookTimeout = (failure: unknown) =>
  JEST_HOOK_TIMEOUT_PATTERN.test(failureMessage(failure));

/**
 * A Jest timeout leaves the test body running, and an unanswered Detox request stays in flight.
 * Either way the next atomic Detox call (disableSynchronization) makes Detox reject what is in
 * flight, which resumes the body and reports its next action's error instead of the real failure.
 */
function failureLeavesDetoxBusy(failure: unknown): boolean {
  return isJestTimeout(failure) || isUnansweredDetoxRequestError(failure);
}

const skipWholeFile = (root: Circus.DescribeBlock) => skipToRetrySet(root, new Set());

const hasEnabledTest = (block: Circus.DescribeBlock): boolean =>
  block.mode !== "skip" &&
  block.children.some(child =>
    child.type === "describeBlock"
      ? hasEnabledTest(child)
      : child.mode !== "skip" && child.mode !== "todo",
  );

const isSpecExclusiveLock = (value: unknown): value is SpecExclusiveLock =>
  typeof value === "object" &&
  value !== null &&
  "tryLock" in value &&
  "release" in value &&
  "takeWaitedMs" in value;

async function captureFailureDiagnostics(
  mergedFeatureFlags: OptionalFeatureMap | undefined,
  failure: unknown,
): Promise<void> {
  const hangCaptures: Promise<unknown>[] = [];
  if (isHardTimeout(failure) || isJestTimeout(failure)) {
    hangCaptures.push(
      withTimeout({
        operation: attachAppThreadStacks(),
        timeoutMs: THREAD_STACKS_TIMEOUT_MS,
        label: "attachAppThreadStacks",
      }),
    );
  }
  // Launch and terminate hangs time out a hook, so a slow test cannot spend this capture.
  if (isJestHookTimeout(failure)) {
    hangCaptures.push(
      withTimeout({
        operation: saveSimulatorDiagnostics(),
        timeoutMs: SIMULATOR_DIAGNOSTICS_TIMEOUT_MS,
        label: "saveSimulatorDiagnostics",
      }),
    );
  }
  await Promise.all(hangCaptures);
  await withTimeout({
    operation: takeSpeculosScreenshot(),
    timeoutMs: FAST_DIAGNOSTIC_TIMEOUT_MS,
    label: "takeSpeculosScreenshot",
  });
  await withTimeout({
    operation: attachSpeculinhoLogsToAllure(),
    timeoutMs: SLOW_DIAGNOSTIC_TIMEOUT_MS,
    label: "attachSpeculinhoLogsToAllure",
  });
  await withTimeout({
    operation: takeAppScreenshot("Test Failure"),
    timeoutMs: FAST_DIAGNOSTIC_TIMEOUT_MS,
    label: "takeAppScreenshot",
  });
  await withTimeout({
    operation: attachWebKitProcessEvents(),
    timeoutMs: WEBKIT_PROCESS_EVENTS_TIMEOUT_MS,
    label: "attachWebKitProcessEvents",
  });
  await withTimeout({
    operation: attachTestExecutionConsoleToAllure(),
    timeoutMs: FAST_DIAGNOSTIC_TIMEOUT_MS,
    label: "attachTestExecutionConsoleToAllure",
  });
  await withTimeout({
    operation: attachSpeculosStartupErrorToAllure(),
    timeoutMs: FAST_DIAGNOSTIC_TIMEOUT_MS,
    label: "attachSpeculosStartupErrorToAllure",
  });
  if (mergedFeatureFlags) {
    await withTimeout({
      operation: allure.attachment(
        "Merged Feature Flags",
        JSON.stringify(mergedFeatureFlags, null, 2),
        "application/json",
      ),
      timeoutMs: FAST_DIAGNOSTIC_TIMEOUT_MS,
      label: "attachMergedFeatureFlags",
    });
  }
  let logs = await withTimeout({
    operation: getLogs(),
    timeoutMs: GET_LOGS_TIMEOUT_MS,
    label: "getLogs",
  });
  if (logs)
    await withTimeout({
      operation: attachFailureLogsToAllure(logs),
      timeoutMs: SLOW_DIAGNOSTIC_TIMEOUT_MS,
      label: "attachFailureLogsToAllure",
    });
  logs = "";

  if (failureLeavesDetoxBusy(failure)) {
    console.info("Skipping native view hierarchy capture: Detox may still be busy with the test");
  } else {
    await withTimeout({
      operation: captureNativeViewHierarchy(),
      timeoutMs: SLOW_DIAGNOSTIC_TIMEOUT_MS,
      label: "captureNativeViewHierarchy",
    });
  }
  console.info("Failure diagnostics capture completed");
}

// Jest's afterAll/teardown hooks are skipped when the worker dies from a signal (CI timeout, manual SIGINT, uncaught exception).
//  Without this, remote Speculos pods leak because nothing ever DELETEs them.
let speculosTerminationHandlersInstalled = false;
function installSpeculosTerminationHandlers() {
  if (speculosTerminationHandlersInstalled) return;
  speculosTerminationHandlersInstalled = true;

  let cleaning = false;
  const releaseAndExit = async (reason: string, exitCode: number) => {
    if (cleaning) return;
    cleaning = true;
    try {
      await withTimeout({
        operation: cleanupAllSpeculos(),
        timeoutMs: SLOW_DIAGNOSTIC_TIMEOUT_MS,
        label: `cleanupAllSpeculos(${reason})`,
      });
    } catch (error) {
      console.info(`Speculos cleanup on ${reason} failed:`, sanitizeError(error));
    } finally {
      process.exit(exitCode);
    }
  };

  process.on("SIGINT", () => void releaseAndExit("SIGINT", 130));
  process.on("SIGTERM", () => void releaseAndExit("SIGTERM", 143));
  process.on("uncaughtException", error => {
    console.error("uncaughtException — releasing Speculos:", sanitizeError(error));
    void releaseAndExit("uncaughtException", 1);
  });
  process.on("unhandledRejection", reason => {
    console.error("unhandledRejection — releasing Speculos:", sanitizeError(reason));
    void releaseAndExit("unhandledRejection", 1);
  });
}

export default class TestEnvironment extends DetoxEnvironment {
  declare global: typeof globalThis;
  declare readonly testPath: string;
  private deferred = false;

  async setup() {
    armWorkerWatchdog();
    setWatchdogState({ spec: this.testPath, phase: "environment setup" });

    const workerId = Number(process.env.JEST_WORKER_ID ?? "1");
    if (workerId > 1) this.setupDeviceForSecondaryWorker(workerId);
    await super.setup();

    setupEnvironment();
    installSpeculosTerminationHandlers();

    const speculosDevicesMap = new Map<string, number>();
    const webSocketObj = {
      wss: undefined,
      ws: undefined,
      messages: {},
      e2eBridgeServer: new Subject<ServerData>(),
    };
    const pendingCallbacksMap = new Map<string, { callback: (data: string) => void }>();
    const appInstance = new Application();

    this.global.app = appInstance;
    this.global.IS_FAILED = false;
    this.global.mergedFeatureFlags = undefined;
    this.global.speculosDevices = speculosDevicesMap;
    this.global.webSocket = webSocketObj;
    this.global.pendingCallbacks = pendingCallbacksMap;

    globalThis.app = appInstance;
    globalThis.IS_FAILED = false;
    globalThis.speculosDevices = speculosDevicesMap;
    globalThis.webSocket = webSocketObj;
    globalThis.pendingCallbacks = pendingCallbacksMap;

    const enums = {
      Account,
      AppInfos,
      CLI,
      Currency,
      Delegate,
      Fee,
      jestExpect: expect,
      shareViewKeyCommand,
      Swap,
      TokenAccount,
      Transaction,
    };

    Object.assign(this.global, enums);
    Object.assign(this.global, cliCommandsUtils);

    Object.assign(globalThis, enums);
    Object.assign(globalThis, cliCommandsUtils);
  }

  private setupDeviceForSecondaryWorker(workerId: number) {
    const configName = process.env.DETOX_CONFIGURATION;
    if (!configName) throw new Error("Missing DETOX_CONFIGURATION environment variable");

    const detoxConfigFile = require("./detox.config.js");
    const targetConfig = detoxConfigFile.configurations[configName];

    const deviceName = `${targetConfig.device}${workerId}`;
    const targetDevice = detoxConfigFile.devices[deviceName];

    if (!targetDevice) {
      throw new Error(
        `Device configuration not found for ${deviceName}, check your detox config file`,
      );
    }

    Object.assign(detoxConfig, { device: targetDevice });
  }

  async teardown() {
    setWatchdogState({ phase: "teardown" });

    try {
      await withTimeout({
        operation: cleanupAllSpeculos(),
        timeoutMs: SLOW_DIAGNOSTIC_TIMEOUT_MS,
        label: "cleanupAllSpeculos",
      });
    } catch (error) {
      console.info("Speculos cleanup on teardown failed:", sanitizeError(error));
    }

    try {
      uninstallConsoleCapture();
      if (this.global.webSocket?.wss) {
        this.global.webSocket.wss.close();
        this.global.webSocket.wss = undefined;
      }
      if (this.global.webSocket?.ws && this.global.webSocket.ws.readyState !== 3) {
        this.global.webSocket.ws.close();
        this.global.webSocket.ws = undefined;
      }

      if (this.global.webSocket?.e2eBridgeServer && !this.global.webSocket.e2eBridgeServer.closed) {
        this.global.webSocket.e2eBridgeServer.complete();
      }

      try {
        const { DeviceManagementKitTransportSpeculos } =
          await import("@ledgerhq/live-dmk-speculos");
        await DeviceManagementKitTransportSpeculos.disconnectAll();
      } catch {
        // Ignore cleanup errors
      }

      global.gc?.();
    } catch (error) {
      console.info("Error during environment teardown :", sanitizeError(error));
    }

    await super.teardown();
    setWatchdogState({ spec: "<idle>", phase: "idle" });
  }

  private specExclusiveLock(): SpecExclusiveLock | undefined {
    const specLock: unknown = Reflect.get(this.global, SPEC_EXCLUSIVE_LOCK);
    return isSpecExclusiveLock(specLock) ? specLock : undefined;
  }

  private specMarker(dir: string) {
    // Detox makes testPath relative to the worker's cwd; markers are looked up by absolute path.
    const specPath = resolve(this.testPath);
    return { specPath, path: join(__dirname, dir, deferralMarkerName(specPath)) };
  }

  /** Skips the whole file, before the app starts, when its broadcast accounts are busy. */
  private async deferIfBroadcastAccountsBusy(state: Circus.State): Promise<boolean> {
    const specLock = this.specExclusiveLock();
    if (!specLock || !hasEnabledTest(state.rootDescribeBlock)) return false;
    try {
      if (await specLock.tryLock()) return false;
    } catch (error) {
      console.warn(`[exclusiveLock] could not check the spec's accounts: ${sanitizeError(error)}`);
      return false;
    }
    skipWholeFile(state.rootDescribeBlock);
    const marker = this.specMarker(LOCK_DEFERRALS_DIR);
    await mkdir(dirname(marker.path), { recursive: true });
    await writeFile(marker.path, marker.specPath);
    console.warn(
      `[exclusiveLock] ${basename(this.testPath)} moved to a later pass: its broadcast accounts are busy`,
    );
    return true;
  }

  /** Only the first attempt is timed: Detox retries write no results. */
  private async recordExclusiveLockWait() {
    const waitedMs = this.specExclusiveLock()?.takeWaitedMs() ?? 0;
    if (isDetoxRetry() || this.deferred || waitedMs === 0) return;
    const marker = this.specMarker(EXCLUSIVE_LOCK_WAITS_DIR);
    await mkdir(dirname(marker.path), { recursive: true });
    await writeFile(marker.path, JSON.stringify({ spec: marker.specPath, waitedMs }));
  }

  async handleTestEvent(event: Circus.Event, state: Circus.State) {
    const phase = watchdogPhase(event, state);
    if (phase) setWatchdogState({ phase });

    if (event.name === "hook_failure") {
      this.global.IS_FAILED = true;
      await captureFailureDiagnostics(this.global.mergedFeatureFlags, event.error);
    }

    await super.handleTestEvent(event, state);

    if (event.name === "test_fn_failure") {
      this.global.IS_FAILED = true;
      await captureFailureDiagnostics(this.global.mergedFeatureFlags, event.error);
    }

    if (event.name === "run_start") await this.onRunStart(state);
    if (event.name === "run_finish") await this.onRunFinish();
  }

  private async onRunStart(state: Circus.State) {
    this.specExclusiveLock()?.takeWaitedMs();
    this.deferred =
      !isDetoxRetry() &&
      isExclusiveLockDeferralPass() &&
      (await this.deferIfBroadcastAccountsBusy(state));
    // A marker left by an earlier attempt of this file in the same Detox run must not outlive it.
    if (!this.deferred) await rm(this.specMarker(LOCK_DEFERRALS_DIR).path, { force: true });
    if (retryTestNames) {
      const kept = skipToRetrySet(state.rootDescribeBlock, retryTestNames);
      // Detox only retries spec files that failed, and narrowing is all-or-nothing, so every
      // retried file contributed at least one name. Matching none means the names and the tree
      // disagree — fail loudly rather than skip the whole file and report a green pass.
      if (kept === 0) {
        throw new Error(
          `E2E_RETRY_TEST_NAMES matched no test in this file, so the retry would run nothing. ` +
            `Expected one of: ${[...retryTestNames].join(" | ")}`,
        );
      }
    }
    resetStderrCaptureForCurrentTest();
    installConsoleCapture();
    await logMemoryUsage();
  }

  private async onRunFinish() {
    try {
      await this.recordExclusiveLockWait();
    } catch (error) {
      console.warn(`[exclusiveLock] could not record the lock wait: ${sanitizeError(error)}`);
    }
    await this.specExclusiveLock()?.release();
  }
}
