import { close as closeBridge, findFreePort, init as initBridge } from "@e2e/bridge/server";
import { getEnv, setEnv } from "@shared/env";
import { exec } from "child_process";
import { device, log } from "detox";
import { allure } from "jest-allure2-reporter/api";
import { Device } from "@ledgerhq/live-e2e-shared/enum/Device";
import { isCurrencyUnsupportedOnLNS } from "@ledgerhq/live-e2e-shared/nanoSSupport";
import { readFile } from "fs/promises";
import { NANO_APP_CATALOG_PATH } from "@e2e/utils/constants";
import { INTERVAL } from "@e2e/utils/timeouts";
import { isNewReceiveFlowPreset } from "@e2e/utils/featureFlagUtils";
import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";
import { ledgerSyncEnvironment } from "@ledgerhq/live-e2e-shared/ledgerSync/environment";
import { FAKE_TRONIFY_PORT } from "@ledgerhq/live-e2e-shared/tronify/constants";

const BASE_DEEPLINK = "ledgerlive://";

export const currencyParam = "?currency=";

/**
 * Waits for a specified amount of time
 * /!\ Do not use it to wait for a specific element, use waitFor instead.
 * @param {number} ms
 */
export async function delay(ms: number) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve("delay complete");
    }, ms);
  });
}

/** @param path the part after "ledgerlive://", e.g. "portfolio", or "discover?param=123"  */
export async function openDeeplink(path?: string) {
  await device.openURL({ url: BASE_DEEPLINK + path });
}

export const describeIfNotNanoS = (...args: Parameters<typeof describe>) =>
  process.env.SPECULOS_DEVICE !== Device.LNS.name
    ? describe(...args)
    : describe.skip("[not available on LNS] " + args[0], args[1]);

export const describeIfNanoS = (...args: Parameters<typeof describe>) =>
  process.env.SPECULOS_DEVICE === Device.LNS.name
    ? describe(...args)
    : describe.skip("[LNS only] " + args[0], args[1]);

type DescribeFn = (...args: Parameters<typeof describe>) => void;

/** Skips `describeFn` when the run uses the new receive flow: QA covers the cases that need the legacy screens. */
export const legacyReceiveDescribe = (describeFn: DescribeFn = describe): DescribeFn =>
  isNewReceiveFlowPreset()
    ? (...args) => describe.skip("[legacy receive only] " + args[0], args[1])
    : describeFn;

/** `describeIfNotNanoS` when one of the currencies is not supported on LNS, `describe` otherwise. */
export const describeIfNanoSSupports = (...currencyIds: string[]) =>
  currencyIds.some(currencyId => isCurrencyUnsupportedOnLNS(currencyId))
    ? describeIfNotNanoS
    : describe;

export function isAndroid(): boolean {
  return device.getPlatform() === "android";
}

export function isIos(): boolean {
  return device.getPlatform() === "ios";
}

/** With iOS synchronization off, a tap during a screen or sheet transition is lost or half handled. */
export async function waitForIosTransitionEnd() {
  if (isIos()) await delay(INTERVAL.long);
}

export function isSpeculosRemote(): boolean {
  return process.env.REMOTE_SPECULOS === "true";
}

// Escapes regex metacharacters so a dynamic value (ticker, provider name, currency name, ...)
// can be embedded in a RegExp and matched literally.
export const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

const DEFAULT_MOCK_SERVER_HOST_PATTERN = ".*device-mock-server.*";

function mockServerDetoxUrlPattern(): string {
  const raw = process.env.MOCK_SERVER_TRANSPORT_URL;
  if (!raw) return DEFAULT_MOCK_SERVER_HOST_PATTERN;
  try {
    const host = new URL(raw).host;
    if (!host) return DEFAULT_MOCK_SERVER_HOST_PATTERN;
    return `.*${escapeRegExp(host)}.*`;
  } catch {
    return DEFAULT_MOCK_SERVER_HOST_PATTERN;
  }
}

export const ANDROID_EMULATOR_HOST = "10.0.2.2";

export function fakeTronifyPort(): number {
  return FAKE_TRONIFY_PORT + Number(process.env.JEST_WORKER_ID ?? 1) - 1;
}

let broadcastsReachOnlyFakeNodes = false;

/** Call while registering a spec whose broadcasts only reach local fake nodes. */
export function allowBroadcastToFakeNodes() {
  broadcastsReachOnlyFakeNodes = true;
}

/** Creates a regex string for Detox URL blacklisting. */
function createDetoxURLBlacklistRegex(): string {
  const patterns = [
    ".*sdk.*.braze.*",
    ".*dust.*.braze.*",
    ".*.googleapis.com/.*",
    ".*clients3.google.com.*",
    ".*tron.coin.ledger.com/wallet/getBrokerage.*",
    ".*global.api.prd.ledger.com/cal.*",
    ".*127.0.0.1.*",
    `.*${ANDROID_EMULATOR_HOST}:${fakeTronifyPort()}.*`,
    ".*speculos.*ldg-tech.com.*",
    mockServerDetoxUrlPattern(),
    ".*optimism.*",
    ".*speculos.ledgerlabs.net.*",
  ];

  return `\\("${patterns.join('","')}"\\)`;
}

export const isAppBroadcastDisabled = () => Boolean(getEnv("DISABLE_TRANSACTION_BROADCAST"));

export async function launchApp(customConfig: Detox.DeviceLaunchAppConfig = {}) {
  const port = await findFreePort();
  await closeBridge();
  const wsToken = initBridge(port);
  const { launchArgs: extraLaunchArgs, ...restConfig } = customConfig;
  await device.launchApp({
    launchArgs: {
      wsPort: port,
      wsToken,
      detoxURLBlacklistRegex: createDetoxURLBlacklistRegex(),
      mock: "0",
      disable_broadcast: isAppBroadcastDisabled() && !broadcastsReachOnlyFakeNodes ? 1 : 0,
      ledger_sync_environment: ledgerSyncEnvironment,
      IS_TEST: true,
      ...extraLaunchArgs,
    },
    languageAndLocale: {
      language: "en-US",
      locale: "en-US",
    },
    ...restConfig,
  });
  return port;
}

export function setupEnvironment() {
  setEnv("DISABLE_APP_VERSION_REQUIREMENTS", true);
  setEnv("MOCK", "");
  process.env.MOCK = "";
  setEnv("DETOX", "1");
  setEnv("E2E_NANO_APP_VERSION_PATH", NANO_APP_CATALOG_PATH);

  const disableBroadcastEnv = process.env.DISABLE_TRANSACTION_BROADCAST;
  const shouldBroadcast = disableBroadcastEnv === "0";
  setEnv("DISABLE_TRANSACTION_BROADCAST", !shouldBroadcast);
}

export const logMemoryUsage = (): Promise<void> => {
  const pid = process.pid;
  const isLinux = process.platform !== "darwin";
  const topArgs = isLinux ? `-b -n 1 -p ${pid}` : `-l 1 -pid ${pid}`;
  return new Promise<void>(resolve => {
    exec(
      `top ${topArgs} | grep "${pid}" | awk '{print ${isLinux ? "$6" : "$8"}}'`,
      async (error: Error | null, stdout: string, stderr: string): Promise<void> => {
        if (error || stderr) {
          log.error(
            `Error getting memory usage:\n Error: ${sanitizeError(error)}\n Stderr: ${stderr}`,
          );
          resolve();
          return;
        }
        const logMessage = `📦 Detox Memory Usage: ${stdout.trim()}`;
        await allure.attachment("Memory Usage Details", logMessage, "text/plain");
        log.warn(logMessage);
        resolve();
      },
    );
  });
};

export async function takeAppScreenshot(screenshotName: string) {
  try {
    const screenshotPath = await device.takeScreenshot(screenshotName);
    if (screenshotPath) {
      const screenshotData = await readFile(screenshotPath);
      await allure.attachment(`App Screenshot: ${screenshotName}`, screenshotData, "image/png");
    }
  } catch (error) {
    log.error(`Error taking app screenshot: ${sanitizeError(error)}`);
  }
}

export async function captureNativeViewHierarchy(
  label = "Native View Hierarchy at failure",
): Promise<void> {
  try {
    await app.common.disableSynchronization();
    const xml = await device.generateViewHierarchyXml();
    if (xml) {
      await allure.attachment(label, xml, "text/xml");
    }
  } catch (error) {
    log.warn(`Could not capture native view hierarchy: ${sanitizeError(error)}`);
  } finally {
    await app.common.enableSynchronization().catch((error: unknown) => {
      log.warn(`Could not re-enable synchronization: ${sanitizeError(error)}`);
    });
  }
}

export const normalizeText = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/\u202F/g, " ")
    .trim();

type TickerAmountOptions = {
  text: string;
  ticker: string;
};

export const parseTickerAmount = (options: TickerAmountOptions) => {
  const { text, ticker } = options;
  const normalized = normalizeText(text).replace(/,/g, "");
  const tickerAmountRegex = new RegExp(String.raw`(-?\d+(?:\.\d+)?)\s*${escapeRegExp(ticker)}`);
  const match = tickerAmountRegex.exec(normalized);
  if (!match) throw new Error(`Unable to parse ${ticker} amount from "${text}"`);
  return Number(match[1]);
};
