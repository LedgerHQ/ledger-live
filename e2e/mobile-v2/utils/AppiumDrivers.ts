/**
 * Utility functions for managing Appium drivers.
 * Facilitates delayed installation of drivers to reduce initial node_modules setup.
 */
import { execFile } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import logger from "@wdio/logger";

export const APPIUM_HOME = path.resolve(".appium");
export const APPIUM_BIN = path.join(APPIUM_HOME, "node_modules", ".bin", "appium");

const execFileAsync = promisify(execFile);

const appiumDriversLogger = logger("Appium drivers");

const APPIUM_VERSION = "4.0.1";

type PinnedDriver = { name: string; version: string };

const PINNED_DRIVER_BY_PLATFORM: Record<string, PinnedDriver> = {
  Android: { name: "uiautomator2", version: "10.1.0" },
  iOS: { name: "xcuitest", version: "13.7.0" },
};

const WDA_DERIVED_DATA = path.join(
  APPIUM_HOME,
  `wda-derived-data-${PINNED_DRIVER_BY_PLATFORM.iOS.version}`,
);

const WDA_PREBUILD_SUCCESS = path.join(WDA_DERIVED_DATA, ".prebuilt-success");

export const WDA_RUNNER_APP_PATH = path.join(
  WDA_DERIVED_DATA,
  "Build",
  "Products",
  "Debug-iphonesimulator",
  "WebDriverAgentRunner-Runner.app",
);

async function installedDriverVersion(name: string): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync(
      APPIUM_BIN,
      ["driver", "list", "--installed", "--json"],
      {
        env: process.env,
      },
    );
    return JSON.parse(stdout)[name]?.version;
  } catch {
    return undefined;
  }
}

async function installedAppiumVersion(): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync(APPIUM_BIN, ["--version"], { env: process.env });
    return stdout.trim();
  } catch {
    return undefined;
  }
}

export async function ensureAppiumServer(): Promise<void> {
  if ((await installedAppiumVersion()) === APPIUM_VERSION) return;

  appiumDriversLogger.info(`Installing appium@${APPIUM_VERSION} into ${APPIUM_HOME}`);
  await execFileAsync(
    "npm",
    ["install", "--prefix", APPIUM_HOME, "--save-exact", "--no-audit", `appium@${APPIUM_VERSION}`],
    { env: process.env },
  );
}

export async function ensureAppiumDriverForPlatform(platformName: string): Promise<void> {
  const driver = PINNED_DRIVER_BY_PLATFORM[platformName];
  if (!driver) throw new Error(`No Appium driver is pinned for platform "${platformName}"`);

  const currentVersion = await installedDriverVersion(driver.name);
  if (currentVersion === driver.version) {
    appiumDriversLogger.info(`Using cached ${driver.name}@${currentVersion} in ${APPIUM_HOME}`);
    return;
  }

  // Appium refuses to install a driver that is already present, so a different version is removed first.
  if (currentVersion !== undefined) {
    appiumDriversLogger.info(`Removing ${driver.name}@${currentVersion} from ${APPIUM_HOME}`);
    await execFileAsync(APPIUM_BIN, ["driver", "uninstall", driver.name], { env: process.env });
  }

  appiumDriversLogger.info(`Installing ${driver.name}@${driver.version} into ${APPIUM_HOME}`);
  await execFileAsync(APPIUM_BIN, ["driver", "install", `${driver.name}@${driver.version}`], {
    env: process.env,
  });
}

export async function ensurePrebuiltWda(): Promise<void> {
  if (existsSync(WDA_PREBUILD_SUCCESS) && existsSync(WDA_RUNNER_APP_PATH)) {
    appiumDriversLogger.info(`Using cached WebDriverAgent at ${WDA_RUNNER_APP_PATH}`);
    return;
  }

  rmSync(WDA_DERIVED_DATA, { recursive: true, force: true });

  const wdaProject = path.join(
    APPIUM_HOME,
    "node_modules",
    "appium-xcuitest-driver",
    "node_modules",
    "appium-webdriveragent",
    "WebDriverAgent.xcodeproj",
  );

  appiumDriversLogger.info(`Prebuilding WebDriverAgent into ${WDA_DERIVED_DATA}`);
  await execFileAsync(
    "xcodebuild",
    [
      "build-for-testing",
      "-project",
      wdaProject,
      "-scheme",
      "WebDriverAgentRunner",
      "-destination",
      "generic/platform=iOS Simulator",
      "-derivedDataPath",
      WDA_DERIVED_DATA,
      "CODE_SIGNING_ALLOWED=NO",
    ],
    { env: process.env, maxBuffer: 50 * 1024 * 1024 },
  );
  writeFileSync(WDA_PREBUILD_SUCCESS, "");
}
