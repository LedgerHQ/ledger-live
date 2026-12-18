import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import logger from "@wdio/logger";
import { formatEnvData, formatFlagsData, sanitizeError } from "@ledgerhq/live-e2e-shared";
import { parseExtraFeatureFlags } from "@ledgerhq/live-e2e-shared/featureFlagsJsonUtils";
import {
  getDeviceFirmwareVersion,
  getSpeculosModel,
} from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { getEnvs } from "@e2e-mobile/bridge/server";
import { getAppliedFeatureFlags } from "@e2e-mobile/utils/featureFlags";

const envLogger = logger("Allure Environment");

const DEFAULT_ALLURE_DIR = path.resolve("artifacts/allure");

function getBridgeEnvPath(allureDir = DEFAULT_ALLURE_DIR): string {
  return path.join(path.resolve(allureDir), ".env-bridge.properties");
}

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

/** Returns true when this process/shard is responsible for writing `environment.properties`. */
export function shouldWriteEnvironmentFile(): boolean {
  const isSecondaryCiShard =
    Boolean(process.env.CI) && Boolean(process.env.SHARD_INDEX) && process.env.SHARD_INDEX !== "1";
  return !isSecondaryCiShard;
}

/**
 * Resolves Speculos firmware and builds static run metadata in memory during `onPrepare`.
 * Skipped on secondary CI shards so they avoid unnecessary firmware lookups.
 */
export async function prepareStaticEnvironment(
  capabilities: WebdriverIO.Capabilities[],
): Promise<string> {
  if (!shouldWriteEnvironmentFile()) return "";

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

  return staticLines ? `${staticLines}\n` : "";
}

/** Returns true once a complete bridge environment snapshot has been saved for this run. */
export function hasBridgeEnvironmentSnapshot(allureDir = DEFAULT_ALLURE_DIR): boolean {
  return existsSync(getBridgeEnvPath(allureDir));
}

/**
 * Captures run-level app feature flags (`FF.*`, from the `setFeatureFlags` snapshot) and app env
 * vars (`ENV.*`, from the bridge) before any spec-level overrides run. Only writes when both payloads arrive cleanly, and
 * preserves the first saved snapshot via exclusive creation (`wx`).
 */
export async function captureBridgeEnvironment(allureDir = DEFAULT_ALLURE_DIR): Promise<void> {
  try {
    const flags = getAppliedFeatureFlags();
    const rawEnvs = await getEnvs();
    if (!flags || !rawEnvs) {
      envLogger.warn("Skipping bridge environment capture: incomplete flags or envs payload");
      return;
    }

    const content = formatFlagsData(flags) + formatEnvData(JSON.parse(rawEnvs));
    if (!content) return;

    const resolvedDir = path.resolve(allureDir);
    await mkdir(resolvedDir, { recursive: true });
    await writeFile(getBridgeEnvPath(resolvedDir), content, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") return;
    envLogger.warn(`Could not capture bridge environment data: ${sanitizeError(error)}`);
  }
}

/** Writes the final `environment.properties` during `onComplete` (CI shard 1 only). */
export async function finalizeEnvironmentFile(
  staticContent: string,
  allureDir = DEFAULT_ALLURE_DIR,
  allureResultsDir = path.join(DEFAULT_ALLURE_DIR, "results"),
): Promise<void> {
  const bridgeEnvPath = getBridgeEnvPath(allureDir);
  const resolvedResultsDir = path.resolve(allureResultsDir);
  const finalEnvPath = path.join(resolvedResultsDir, "environment.properties");

  try {
    if (!shouldWriteEnvironmentFile()) {
      await rm(finalEnvPath, { force: true });
      return;
    }

    const bridgeContent = await readFile(bridgeEnvPath, "utf8").catch(() => "");
    const combined = `${staticContent}${bridgeContent}`;
    if (!combined) return;

    await mkdir(resolvedResultsDir, { recursive: true });
    await writeFile(finalEnvPath, combined, "utf8");
  } finally {
    await rm(bridgeEnvPath, { force: true });
  }
}
