import { test as base, Page, ElectronApplication, ChromiumBrowserContext } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "fs/promises";
import cloneDeep from "lodash/cloneDeep";
import merge from "lodash/merge";
import * as path from "path";
import type { PartialFeatures } from "@shared/feature-flags";
import { setEnv } from "@shared/env";

import { Application } from "tests/page";
import { safeAppendFile, NANO_APP_CATALOG_PATH } from "tests/utils/fileUtils";
import { launchApp } from "tests/utils/electronUtils";
import {
  captureArtifacts,
  addTeamOwner,
  TEAM_OWNER_ANNOTATION_TYPE,
  addAnnotationLinks,
  attachMergedFeatureFlags,
  attachSpeculinhoLogs,
} from "tests/utils/allureUtils";
import { isLastRetry } from "tests/utils/testInfoUtils";
import { PageLogCollector } from "tests/utils/pageLogCollector";
import { randomUUID } from "crypto";
import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import {
  EXCLUSIVE_LOCK_FIXTURE_TIMEOUT,
  lockDeclaredTargets,
  type LockDeclaration,
} from "tests/utils/exclusiveLock";
import type { Lease } from "@ledgerhq/live-e2e-shared/exclusiveLock";
import { launchSpeculos, cleanSpeculos } from "tests/utils/speculosUtils";
import {
  canSkipSpeculosLaunch,
  executeCliCommands,
  runCliCommandsOnLaunchedApps,
  type CliCommand,
} from "tests/utils/cliFixtureUtils";
import { getSpeculosAddress, SpeculosDevice } from "@ledgerhq/live-e2e-shared/speculos";
import { showSpeculosScreen } from "@ledgerhq/live-e2e-shared/speculosScreen";
import { attachNetworkLogging } from "tests/utils/networkLogging";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { unregisterAllTransportModules } from "@ledgerhq/live-common/hw/index";
import { getMergedFeatureFlags } from "tests/utils/featureFlagUtils";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { BASE_USERDATA } from "tests/fixtures/baseUserdata";

export type { CliCommand };

const SIGNED_IN_CARD_SESSION_ENV = "CARD_SESSION_BOOTSTRAP";

/** Mutable Speculos handle: {@link current} is always the latest device for teardown and env. */
type SpeculosFixtureHandle = {
  get current(): SpeculosDevice;
  get device(): SpeculosDevice | undefined;
  relaunch: (appName: string) => Promise<SpeculosDevice>;
  onRelaunch?: (device: SpeculosDevice) => Promise<void>;
  /** Stops the device mid-test, e.g. to simulate a lost connection. */
  stop: () => Promise<void>;
};

type TestFixtures = {
  lang: string;
  theme: "light" | "dark" | "no-preference" | undefined;
  speculosApp: AppInfos;
  /** Starts from an empty app.json instead of {@link BASE_USERDATA}. */
  freshInstall: boolean;
  /** A file of tests/userdata, merged over the base. */
  userdata?: string;
  /** Slices of `data` merged over the base and the userdata file; `settings` still wins. */
  appState?: Record<string, unknown>;
  settings: Record<string, unknown>;
  userdataDestinationPath: string;
  userdataOriginalFile?: string;
  userdataFile: string;
  env: Record<string, string>;
  electronApp: ElectronApplication;
  page: Page;
  /** Webview (e.g. swap live app) console and network logs, attached to Allure on failure. */
  webviewCollector: PageLogCollector;
  featureFlags: PartialFeatures;
  simulateCamera: string;
  app: Application;
  cliCommands?: CliCommand[];
  cliCommandsOnApp?: {
    app: AppInfos;
    cmd: CliCommand;
  }[];
  localManifestOverride?: LiveAppManifest[];
  /** Seeds webview localStorage before load, for hosts with this prefix. */
  webviewLocalStorage?: {
    hostnamePrefix: string;
    entries: (context: { userdataFile: string }) => Promise<Record<string, string>>;
  };
  /** Coin-config keys merged over the default and remote config, as Developer settings would. */
  coinConfigOverrides?: Record<string, unknown>;
  /** App config selections by switch id, which the app resolves at boot instead of its stored ones. */
  appConfig?: Record<string, "prod" | "staging" | "dev">;
  teamOwner?: Team;
  teamOwnerLabel: void;
  annotationLinks: void;
  speculos: SpeculosFixtureHandle;
  speculosForSetupOnly?: boolean;
  lockDeclaration: LockDeclaration;
  exclusiveLock: Lease;
};

const IS_DEBUG_MODE = !!process.env.PWDEBUG;

setEnv("DISABLE_APP_VERSION_REQUIREMENTS", true);
setEnv(
  "SWAP_API_BASE",
  process.env.SWAP_API_BASE || "https://global.api.stg.ledger-test.com/swap/v5",
);

export const test = base.extend<TestFixtures>({
  env: undefined,
  lang: "en-US",
  theme: "dark",
  freshInstall: false,
  userdata: undefined,
  appState: undefined,
  settings: { shareAnalytics: false, hasSeenAnalyticsOptInPrompt: true },
  featureFlags: undefined,
  simulateCamera: undefined,
  speculosApp: undefined,
  cliCommands: [],
  cliCommandsOnApp: [],
  localManifestOverride: undefined,
  webviewLocalStorage: undefined,
  coinConfigOverrides: undefined,
  appConfig: undefined,
  teamOwner: undefined,
  speculosForSetupOnly: false,
  lockDeclaration: {},

  // Automatic fixtures are set up before the others, so the lock is held before Speculos and the
  // app start, and released after they stop, unless the test releases it sooner. The Allure labels
  // and links come first, so a test whose lock fails still reports them.
  exclusiveLock: [
    async (
      { teamOwnerLabel: _teamOwnerLabel, annotationLinks: _annotationLinks, lockDeclaration, env },
      use,
      testInfo,
    ) => {
      const lease = await lockDeclaredTargets({ declaration: lockDeclaration, env, testInfo });
      try {
        await use({ release: () => lease?.release() ?? Promise.resolve() });
      } finally {
        await lease?.release();
      }
    },
    { auto: true, timeout: EXCLUSIVE_LOCK_FIXTURE_TIMEOUT },
  ],

  teamOwnerLabel: [
    async ({ teamOwner }, use, testInfo) => {
      const hasStaticTeam = testInfo.annotations.some(
        annotation => annotation.type === TEAM_OWNER_ANNOTATION_TYPE,
      );
      if (teamOwner !== undefined && !hasStaticTeam) {
        await addTeamOwner(teamOwner);
      }
      await use();
    },
    { auto: true },
  ],

  annotationLinks: [
    async ({}, use, testInfo) => {
      await addAnnotationLinks(testInfo.annotations);
      await use();
    },
    { auto: true },
  ],

  app: async ({ page, electronApp, webviewCollector }, use) => {
    const app = new Application({ page, electronApp, webviewCollector });
    await use(app);
  },

  userdataDestinationPath: async (
    {
      freshInstall,
      userdataOriginalFile,
      appState,
      settings,
      localManifestOverride,
      coinConfigOverrides,
      appConfig,
    },
    use,
  ) => {
    const userdataDestinationPath = path.join(__dirname, "../artifacts/userdata", randomUUID());
    // create userdata path
    await mkdir(userdataDestinationPath, { recursive: true });

    const baseUserData = freshInstall ? {} : cloneDeep(BASE_USERDATA);
    const fileUserData = userdataOriginalFile
      ? await readFile(userdataOriginalFile, { encoding: "utf-8" }).then(JSON.parse)
      : {};

    const userData = merge(
      baseUserData,
      fileUserData,
      { data: cloneDeep(appState) },
      { data: { settings: cloneDeep(settings) } },
    );
    if (process.env.DEV_TOOLS) {
      // Applied after the base, which pins `developerMode: false`.
      merge(userData, {
        data: { settings: { developerMode: true, enablePlatformDevTools: true } },
      });
    }
    if (localManifestOverride?.length) {
      userData.data = userData.data || {};
      userData.data.discover = userData.data.discover || {};
      userData.data.discover.localLiveApp = localManifestOverride;
    }
    if (coinConfigOverrides) {
      // Over any overrides the userdata file already carries, not in place of them.
      merge(userData, { data: { coinConfigOverrides: { overrides: coinConfigOverrides } } });
    }
    if (appConfig) {
      merge(userData, { data: { PLAYWRIGHT_RUN: { appConfig } } });
    }
    await writeFile(`${userdataDestinationPath}/app.json`, JSON.stringify(userData));
    await use(userdataDestinationPath);
  },
  userdataOriginalFile: async ({ userdata }, use) => {
    await use(userdata && path.join(__dirname, "../userdata/", `${userdata}.json`));
  },
  userdataFile: async ({ userdataDestinationPath }, use) => {
    const fullFilePath = path.join(userdataDestinationPath, "app.json");
    await use(fullFilePath);
  },

  speculos: async (
    { speculosApp, cliCommands, userdataDestinationPath, cliCommandsOnApp, speculosForSetupOnly },
    use,
    testInfo,
  ) => {
    let currentDevice: SpeculosDevice | undefined;

    const handle: SpeculosFixtureHandle = {
      get current(): SpeculosDevice {
        if (!currentDevice) {
          base.abort("[E2E] speculos fixture: no device (missing speculosApp?)");
        }
        return currentDevice;
      },
      get device() {
        return currentDevice;
      },
      relaunch: async (appName: string) => {
        currentDevice = await launchSpeculos({
          appName,
          testTitle: testInfo.title,
          previousDevice: currentDevice,
        });
        await showSpeculosScreen(currentDevice.id);
        await handle.onRelaunch?.(currentDevice);
        return currentDevice;
      },
      stop: async () => {
        if (!currentDevice) return;
        if (!(await cleanSpeculos(currentDevice))) {
          throw new Error(`[E2E] Speculos ${currentDevice.id} was not released`);
        }
        currentDevice = undefined;
      },
    };

    try {
      setEnv("PLAYWRIGHT_RUN", true);
      setEnv("E2E_NANO_APP_VERSION_PATH", NANO_APP_CATALOG_PATH);

      setEnv("MOCK", "");
      process.env.MOCK = "";

      unregisterAllTransportModules();

      if (cliCommandsOnApp?.length) {
        await runCliCommandsOnLaunchedApps({
          commands: cliCommandsOnApp,
          testTitle: testInfo.title,
          userdataDestinationPath,
        });
      }

      if (speculosApp && !canSkipSpeculosLaunch(speculosForSetupOnly, cliCommands)) {
        currentDevice = await launchSpeculos({
          appName: speculosApp.name,
          testTitle: testInfo.title,
        });
        await showSpeculosScreen(currentDevice.id);
      }

      if (speculosApp) {
        await executeCliCommands(cliCommands, userdataDestinationPath);
      }

      await use(handle);
    } finally {
      if (currentDevice) {
        await cleanSpeculos(currentDevice);
      }
    }
  },

  electronApp: async (
    { lang, theme, userdataDestinationPath, env, featureFlags, simulateCamera, speculos },
    use,
    testInfo,
  ) => {
    const mergedFeatureFlags = getMergedFeatureFlags({
      testFlags: featureFlags,
    });

    // default environment variables
    env = Object.assign(
      {
        ...process.env,
        VERBOSE: true,
        MOCK: undefined,
        MOCK_COUNTERVALUES: undefined,
        HIDE_DEBUG_MOCK: true,
        CI: process.env.CI || undefined,
        PLAYWRIGHT_RUN: true,
        // Make CSV export filename unique per test (parallel-safe + traceable to a test id).
        PLAYWRIGHT_EXPORT_CSV_PATH: `./ledgerwallet-operations-${testInfo.testId}.csv`,
        LEDGER_MIN_HEIGHT: 768,
        FEATURE_FLAGS: JSON.stringify(mergedFeatureFlags),
        MANAGER_DEV_MODE: true,
        SPECULOS_API_PORT: speculos.device ? String(speculos.device.port) : undefined,
        SPECULOS_ADDRESS: speculos.device ? getSpeculosAddress() : undefined,
        SPECULOS_SESSION_TOKEN: speculos.device ? process.env.SPECULOS_SESSION_TOKEN : undefined,
        DISABLE_TRANSACTION_BROADCAST: process.env.DISABLE_TRANSACTION_BROADCAST || "1",
        ...(process.env.DEV_TOOLS && { DEV_TOOLS_MODE: process.env.DEV_TOOLS_MODE || "detach" }),
      },
      env,
    );
    delete env[SIGNED_IN_CARD_SESSION_ENV];

    // launch app
    const windowSize = { width: 1024, height: 768 };
    const isRetryOfFailedTest = testInfo.retry > 0;

    const electronApp: ElectronApplication = await launchApp({
      env,
      lang,
      theme,
      userdataDestinationPath,
      simulateCamera,
      windowSize,
      recordVideo: isRetryOfFailedTest && isLastRetry(testInfo),
    });

    await use(electronApp);

    // Attach merged feature flags on failure only — they add noise to green tests (QAA-1433).
    if (testInfo.status === "failed" || testInfo.status === "timedOut") {
      await attachMergedFeatureFlags(testInfo, mergedFeatureFlags);
    }

    try {
      await electronApp.close();
    } catch {
      // App may already be closed when capturing failure video
    }

    try {
      if (process.platform === "win32") {
        const powershell = path.win32.join(
          process.env.SystemRoot ?? "C:/Windows",
          "System32/WindowsPowerShell/v1.0/powershell.exe",
        );
        execFileSync(powershell, [
          "-NoProfile",
          "-Command",
          `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*${path.basename(userdataDestinationPath)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`,
        ]);
      } else {
        execFileSync("pkill", ["-f", userdataDestinationPath]);
      }
    } catch {
      // No lingering process (only Reset App reboots the main process into a new instance)
    }
  },
  webviewCollector: async ({ electronApp }, use) => {
    const webviewCollector = new PageLogCollector();
    webviewCollector.attachWebview(electronApp, await electronApp.firstWindow());
    await use(webviewCollector);
  },
  page: async (
    {
      electronApp,
      speculos,
      cliCommandsOnApp,
      webviewCollector,
      webviewLocalStorage,
      userdataFile,
    },
    use,
    testInfo,
  ) => {
    // The app is already running, so a failure here still closes it.
    if (webviewLocalStorage) {
      const { hostnamePrefix, entries } = webviewLocalStorage;
      await electronApp.context().addInitScript(
        ({ hostnamePrefix, entries }) => {
          if (!location.hostname.startsWith(hostnamePrefix)) return;
          for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        },
        { hostnamePrefix, entries: await entries({ userdataFile }) },
      );
    }

    // app is ready
    const page = await electronApp.firstWindow();
    page.setDefaultTimeout(TIMEOUT.xlarge);

    attachNetworkLogging(page, testInfo);
    // capture main app (Ledger Wallet) network logs, attached to Allure on failure
    const appCollector = new PageLogCollector();
    appCollector.attach(page);

    if (process.env.PLAYWRIGHT_CPU_THROTTLING_RATE) {
      const client = await (page.context() as ChromiumBrowserContext).newCDPSession(page);
      await client.send("Emulation.setCPUThrottlingRate", {
        rate: parseInt(process.env.PLAYWRIGHT_CPU_THROTTLING_RATE),
      });
    }

    // record all logs into an artifact
    const logFile = testInfo.outputPath("logs.log");
    page.on("console", msg => {
      const txt = msg.text();
      if (IS_DEBUG_MODE && msg.type() == "error") {
        console.error(txt);
      }
      if (IS_DEBUG_MODE) {
        // Direct Electron console to Node terminal.
        console.log(txt);
      }
      safeAppendFile(logFile, `${txt}\n`);
    });

    // app is loaded: on a slow CI runner, start-up takes longer than 30s
    await page.waitForLoadState("domcontentloaded", { timeout: TIMEOUT.xxxlarge });
    await page.waitForSelector("#loader-container", { state: "hidden", timeout: TIMEOUT.xxxlarge });

    // A relaunched remote Speculos is a new session, on its own URL and token.
    // A local one keeps its port, so the app needs no update.
    if (process.env.REMOTE_SPECULOS === "true") {
      speculos.onRelaunch = () =>
        page.evaluate(({ address, token }) => window.ledger.setSpeculosTarget(address, token), {
          address: getSpeculosAddress(),
          token: process.env.SPECULOS_SESSION_TOKEN,
        });
    }

    // use page in the test
    await use(page);

    // Take screenshot and video only on failure
    if (testInfo.status !== "passed") {
      const takeSpeculosScreenshot = Boolean(
        speculos.device || (cliCommandsOnApp?.length ?? 0) > 0,
      );
      await captureArtifacts({
        page,
        testInfo,
        electronApp,
        takeSpeculosScreenshot,
        webviewCollector,
        appCollector,
      });

      if (process.env.REMOTE_SPECULOS === "true" && speculos.device) {
        await attachSpeculinhoLogs(testInfo, speculos.device.id);
      }
    }

    // Remove video if test passed
    if (testInfo.status === "passed") {
      await electronApp.close();
      await page.video()?.delete();
    }
  },
});

export default test;
