import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import logger from "@wdio/logger";
import { formatEnvData, formatFlagsData, sanitizeError } from "@ledgerhq/live-e2e-shared";
import { parseExtraFeatureFlags } from "@ledgerhq/live-e2e-shared/featureFlagsJsonUtils";
import {
  getDeviceFirmwareVersion,
  getSpeculosModel,
} from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { getEnvs, getFlags } from "@e2e-mobile/bridge/server";

const envLogger = logger("Allure Environment");

const ALLURE_DIR = path.resolve("artifacts/allure");
const ALLURE_RESULTS_DIR = path.join(ALLURE_DIR, "results");
const STATIC_ENV_PATH = path.join(ALLURE_DIR, ".env-static.properties");
const BRIDGE_ENV_PATH = path.join(ALLURE_DIR, ".env-bridge.properties");
const FINAL_ENV_PATH = path.join(ALLURE_RESULTS_DIR, "environment.properties");

function formatEntries(entries: Record<string, string | undefined>): string {
  return Object.entries(entries)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key} = ${value}`)
    .join("\n");
}

function getMobileDeviceName(capabilities: WebdriverIO.Capabilities[]): string {
  if (process.env.DEVICE_INFO) return process.env.DEVICE_INFO;
  const first = capabilities[0];
  const deviceName = first?.["appium:avd"] ?? first?.["appium:deviceName"];
  return typeof deviceName === "string" ? deviceName : "Unknown device";
}

async function readPackageMetadata(): Promise<{
  name?: string;
  version?: string;
  wdioVersion?: string;
}> {
  try {
    const raw = await readFile(path.resolve("package.json"), "utf8");
    const pkg = JSON.parse(raw);
    return {
      name: typeof pkg.name === "string" ? pkg.name : undefined,
      version: typeof pkg.version === "string" ? pkg.version : undefined,
      wdioVersion:
        typeof pkg.devDependencies?.webdriverio === "string"
          ? pkg.devDependencies.webdriverio
          : undefined,
    };
  } catch {
    return {};
  }
}

/** Resolves Speculos firmware and stages static run metadata during `onPrepare`. */
export async function prepareEnvironmentFile(
  capabilities: WebdriverIO.Capabilities[],
): Promise<void> {
  try {
    await getDeviceFirmwareVersion(getSpeculosModel());
  } catch (error) {
    envLogger.warn(`Failed to resolve Speculos firmware version: ${sanitizeError(error)}`);
  }

  const pkg = await readPackageMetadata();
  const staticLines = formatEntries({
    SPECULOS_DEVICE: process.env.SPECULOS_DEVICE,
    SPECULOS_FIRMWARE_VERSION: process.env.SPECULOS_FIRMWARE_VERSION,
    SPECULOS_APP_PROVIDER: process.env.SPECULOS_APP_PROVIDER,
    MOBILE_DEVICE: getMobileDeviceName(capabilities),
    E2E_MOBILE_FEATURE_FLAGS: process.env.E2E_MOBILE_FEATURE_FLAGS,
    E2E_FEATURE_FLAGS_JSON: JSON.stringify(
      parseExtraFeatureFlags(process.env.E2E_FEATURE_FLAGS_JSON),
    ),
    path: process.cwd(),
    "version.node": process.version,
    "version.wdio": pkg.wdioVersion,
    "package.name": pkg.name,
    "package.version": pkg.version,
  });

  await mkdir(ALLURE_DIR, { recursive: true });
  await writeFile(STATIC_ENV_PATH, `${staticLines}\n`, "utf8");
}

/**
 * Captures app feature flags (`FF.*`) and app env vars (`ENV.*`) from the bridge once per run.
 * Uses exclusive file creation (`wx`) so parallel workers do not duplicate or overwrite entries.
 */
export async function captureBridgeEnvironmentOnce(): Promise<void> {
  try {
    const [rawFlags, rawEnvs] = await Promise.all([getFlags(), getEnvs()]);
    const flagsData = rawFlags ? formatFlagsData(JSON.parse(rawFlags)) : "";
    const envsData = rawEnvs ? formatEnvData(JSON.parse(rawEnvs)) : "";
    const content = flagsData + envsData;
    if (!content) return;

    await mkdir(ALLURE_DIR, { recursive: true });
    await writeFile(BRIDGE_ENV_PATH, content, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    // EEXIST means another worker already captured the bridge environment for this run.
    if (error instanceof Error && "code" in error && error.code === "EEXIST") return;
    envLogger.warn(`Could not capture bridge environment data: ${sanitizeError(error)}`);
  }
}

/** Writes the final `environment.properties` during `onComplete` (CI shard 1 only). */
export async function finalizeEnvironmentFile(): Promise<void> {
  const skipForSecondaryCiShard =
    Boolean(process.env.CI) && Boolean(process.env.SHARD_INDEX) && process.env.SHARD_INDEX !== "1";

  try {
    if (skipForSecondaryCiShard) {
      await rm(FINAL_ENV_PATH, { force: true });
      return;
    }

    const [staticContent, bridgeContent] = await Promise.all([
      readFile(STATIC_ENV_PATH, "utf8").catch(() => ""),
      readFile(BRIDGE_ENV_PATH, "utf8").catch(() => ""),
    ]);

    const combined = `${staticContent}${bridgeContent}`;
    if (!combined) return;

    await mkdir(ALLURE_RESULTS_DIR, { recursive: true });
    await writeFile(FINAL_ENV_PATH, combined, "utf8");
  } finally {
    await Promise.all([rm(STATIC_ENV_PATH, { force: true }), rm(BRIDGE_ENV_PATH, { force: true })]);
  }
}
