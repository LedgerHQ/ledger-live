import invariant from "invariant";
import { log } from "@ledgerhq/logs";
import {
  createSpeculosDevice,
  conventionalAppSubpath,
  releaseSpeculosDevice,
  SpeculosTransport,
} from "@ledgerhq/live-common/load/speculos";
import { existsSync } from "fs";
import path from "path";
import { createSpeculosDeviceCI, releaseSpeculosDeviceCI } from "./speculosCI";
import { forgetSpeculosScreen, registerSpeculosScreen } from "./speculosScreen";
import { SPECULOS_VNC_PASSWORD } from "@ledgerhq/speculos-transport";
import { DeviceModelId } from "@ledgerhq/devices";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import axios from "axios";
import { getEnv } from "@shared/env";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { DeviceLabels } from "./enum/DeviceLabels";
import { TIMEOUT } from "./timeouts";
import { Account } from "./enum/Account";
import { Currency } from "./enum/Currency";
import { sendBTC, sendBTCBasedCoin } from "./families/bitcoin";
import { sendEVM } from "./families/evm";
import { sendPolkadot } from "./families/polkadot";
import { sendAlgorand } from "./families/algorand";
import { sendTron } from "./families/tron";
import { sendStellar } from "./families/stellar";
import { delegateCardano, sendCardano } from "./families/cardano";
import { sendXRP } from "./families/xrp";
import { delegateAptos, sendAptos } from "./families/aptos";
import { sendHedera } from "./families/hedera";
import { delegateNear } from "./families/near";
import { delegateCosmos, sendCosmos } from "./families/cosmos";
import { sendFilecoin } from "./families/filecoin";
import { sendKaspa } from "./families/kaspa";
import { delegateSolana, sendSolana } from "./families/solana";
import { delegateTezos, sendTezos } from "./families/tezos";
import { delegateCelo } from "./families/celo";
import { delegateMultiversX } from "./families/multiversX";
import { Transaction } from "./models/Transaction";
import { Delegate } from "./models/Delegate";
import { Swap } from "./models/Swap";
import { delegateOsmosis, sendOsmosis } from "./families/osmosis";
import { AppInfos } from "./enum/AppInfos";
import type { PerpsProvider } from "./enum/Provider";
import { DEVICE_LABELS_CONFIG } from "./data/deviceLabelsData";
import { sendSui, delegateSui } from "./families/sui";
import { sendConcordium } from "./families/concordium";
import {
  getDeviceFirmwareVersion,
  getNanoAppCatalogMap,
  getSpeculosModel,
  isTouchDevice,
} from "./speculosAppVersion";
import { CONTACTS_ETHEREUM_APP_VERSION, CONTACTS_OS_VERSION_BY_MODEL } from "./contacts";
import {
  pressAndRelease,
  longPressAndRelease,
  swipeRight,
} from "./deviceInteraction/TouchDeviceSimulator";
import { withDeviceController } from "./deviceInteraction/DeviceController";
import { retryAxiosRequest } from "./deviceInteraction/retryAxiosRequest";
import { sanitizeError } from ".";
import { sendVechain } from "./families/vechain";
import { getDeviceCoordinates } from "./deviceCoordinates";
import { sendInternetComputer } from "./families/internet_computer";
import { sleep } from "./index";
import { delegateMina, sendMina } from "./families/mina";
import { sendAleo } from "./families/aleo";
import { expectDeviceAmount, type DeviceAmount } from "./deviceAmount";

const isSpeculosRemote = process.env.REMOTE_SPECULOS === "true";
const SCREEN_POLL_INTERVAL_MS = 500;
const SWAP_REVIEW_TRANSACTION_TIMEOUT_MS = TIMEOUT.xxxlarge;
// Derived from timeout + interval so the budget can't silently drift if either changes.
export const SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS = Math.ceil(
  SWAP_REVIEW_TRANSACTION_TIMEOUT_MS / SCREEN_POLL_INTERVAL_MS,
);

const SEND_REVIEW_TRANSACTION_TIMEOUT_MS = TIMEOUT.xxxlarge;
export const SEND_REVIEW_TRANSACTION_MAX_ATTEMPTS = Math.ceil(
  SEND_REVIEW_TRANSACTION_TIMEOUT_MS / SCREEN_POLL_INTERVAL_MS,
);

/** The budget of a device-screen wait that does not set its own. */
const SCREEN_WAIT_MAX_ATTEMPTS = Math.ceil(TIMEOUT.xlarge / SCREEN_POLL_INTERVAL_MS);

export type Spec = {
  currency?: CryptoCurrency;
  appQuery: {
    model: DeviceModelId;
    appName: string;
    appVersion?: string;
    /** Pins the OS the app binary is looked up under, instead of the catalog's latest. */
    firmware?: string;
  };
  dependencies?: Dependency[];
  onSpeculosDeviceCreated?: (device: Device) => Promise<void>;
};

/** `provider` is the catalog provider the version came from; unset when the version is pinned. */
export type Dependency = { name: string; appVersion?: string; provider?: number };
export type SpeculosDevice = {
  id: string;
  port: number;
  appName?: string;
  appVersion?: string;
  appProvider?: number;
  dependencies?: Dependency[];
};

/** The Speculos apps of a test, as reported in its Allure description. */
export function describeSpeculosApps(device: SpeculosDevice): string {
  const label = (version?: string, provider?: number) =>
    provider === undefined ? (version ?? "") : `${version ?? ""}, provider ${provider}`;

  let info = `App: ${device.appName ?? ""} (${label(device.appVersion, device.appProvider)})`;
  if (device.dependencies?.length) {
    const dependencies = device.dependencies.map(
      dep => `${dep.name} (${label(dep.appVersion, dep.provider)})`,
    );
    info += `\nDependencies: ${dependencies.join(", ")}`;
  }
  return info;
}

export function setExchangeDependencies(dependencies: Dependency[]) {
  const map = new Map<string, Dependency>();
  for (const dep of dependencies) {
    if (!map.has(dep.name)) {
      map.set(dep.name, dep);
    }
  }
  specs["Exchange"].dependencies = Array.from(map.values());
}

type AppBinaryOptions = { name: string; version: string };

type Specs = {
  [key: string]: Spec;
};

export type Device = {
  transport: SpeculosTransport;
  id: string;
  appPath: string;
};

export const specs: Specs = {
  Bitcoin: {
    currency: getCryptoCurrencyById("bitcoin"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Bitcoin",
    },
    dependencies: [],
  },
  Aptos: {
    currency: getCryptoCurrencyById("aptos"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Aptos",
    },
    dependencies: [],
  },
  Exchange: {
    appQuery: {
      model: getSpeculosModel(),
      appName: "Exchange",
    },
    dependencies: [],
  },
  LedgerSync: {
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ledger Sync",
    },
    dependencies: [],
  },
  Dogecoin: {
    currency: getCryptoCurrencyById("dogecoin"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Dogecoin",
    },
    dependencies: [],
  },
  Ethereum: {
    currency: getCryptoCurrencyById("ethereum"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ethereum",
    },
    dependencies: [],
  },
  // No currency, so resolution uses the pinned binary instead of the catalog Ethereum app.
  Ethereum_Contacts: {
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ethereum",
      appVersion: CONTACTS_ETHEREUM_APP_VERSION,
      firmware: CONTACTS_OS_VERSION_BY_MODEL[getSpeculosModel()],
    },
    dependencies: [],
  },
  Hyperliquid: {
    appQuery: {
      model: getSpeculosModel(),
      appName: "Hyperliquid",
    },
    dependencies: [{ name: "Ethereum" }],
  },
  Ethereum_Classic: {
    currency: getCryptoCurrencyById("ethereum_classic"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ethereum Classic",
    },
    dependencies: [{ name: "Ethereum" }],
  },
  Bitcoin_Testnet: {
    currency: getCryptoCurrencyById("bitcoin_testnet"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Bitcoin Test",
    },
    dependencies: [],
  },
  Solana: {
    currency: getCryptoCurrencyById("solana"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Solana",
    },
    dependencies: [],
  },
  Cardano: {
    currency: getCryptoCurrencyById("cardano"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "CardanoADA",
    },
    dependencies: [],
  },
  Polkadot: {
    currency: getCryptoCurrencyById("polkadot"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Polkadot",
    },
    dependencies: [],
  },
  Tron: {
    currency: getCryptoCurrencyById("tron"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Tron",
    },
    dependencies: [],
  },
  XRP: {
    currency: getCryptoCurrencyById("ripple"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "XRP",
    },
    dependencies: [],
  },
  Stellar: {
    currency: getCryptoCurrencyById("stellar"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Stellar",
    },
    dependencies: [],
  },
  Bitcoin_Cash: {
    currency: getCryptoCurrencyById("bitcoin_cash"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Bitcoin Cash",
    },
    dependencies: [],
  },
  Algorand: {
    currency: getCryptoCurrencyById("algorand"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Algorand",
    },
    dependencies: [],
  },
  Cosmos: {
    currency: getCryptoCurrencyById("cosmos"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Cosmos",
    },
    dependencies: [],
  },
  Tezos: {
    currency: getCryptoCurrencyById("tezos"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "TezosWallet",
    },
    dependencies: [],
  },
  Polygon: {
    currency: getCryptoCurrencyById("polygon"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ethereum",
    },
    dependencies: [],
  },
  BNB_Smart_Chain: {
    currency: getCryptoCurrencyById("bsc"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ethereum",
    },
    dependencies: [],
  },
  Ton: {
    currency: getCryptoCurrencyById("ton"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "TON",
    },
    dependencies: [],
  },
  Near: {
    currency: getCryptoCurrencyById("near"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "NEAR",
    },
    dependencies: [],
  },
  Multivers_X: {
    currency: getCryptoCurrencyById("elrond"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "MultiversX",
    },
    dependencies: [],
  },
  Osmosis: {
    currency: getCryptoCurrencyById("osmo"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Cosmos",
    },
    dependencies: [],
  },
  Injective: {
    currency: getCryptoCurrencyById("injective"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Cosmos",
    },
    dependencies: [],
  },
  Babylon: {
    currency: getCryptoCurrencyById("babylon"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Cosmos",
    },
    dependencies: [],
  },
  Celo: {
    currency: getCryptoCurrencyById("celo"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Celo",
    },
    dependencies: [],
  },
  Sei: {
    currency: getCryptoCurrencyById("sei_evm"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Sei",
    },
    dependencies: [AppInfos.ETHEREUM],
  },
  Litecoin: {
    currency: getCryptoCurrencyById("litecoin"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Litecoin",
    },
    dependencies: [],
  },
  Kaspa: {
    currency: getCryptoCurrencyById("kaspa"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Kaspa",
    },
    dependencies: [],
  },
  Filecoin: {
    currency: getCryptoCurrencyById("filecoin"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Filecoin",
    },
    dependencies: [],
  },
  Hedera: {
    currency: getCryptoCurrencyById("hedera"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Hedera",
    },
    dependencies: [],
  },
  Hedera_Testnet: {
    currency: getCryptoCurrencyById("hedera_testnet"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Hedera",
    },
    dependencies: [],
  },
  Sui: {
    currency: getCryptoCurrencyById("sui"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Sui",
    },
    dependencies: [],
  },
  Base: {
    currency: getCryptoCurrencyById("base"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Ethereum",
    },
    dependencies: [],
  },
  Vechain: {
    currency: getCryptoCurrencyById("vechain"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Vechain",
    },
    dependencies: [],
  },
  Zcash: {
    currency: getCryptoCurrencyById("zcash"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Zcash",
    },
    dependencies: [],
  },
  Aleo: {
    currency: getCryptoCurrencyById("aleo"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Aleo",
    },
    dependencies: [],
  },
  Internet_Computer: {
    currency: getCryptoCurrencyById("internet_computer"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "InternetComputer",
    },
    dependencies: [],
  },
  Mina: {
    currency: getCryptoCurrencyById("mina"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Mina",
    },
    dependencies: [],
  },
  Concordium: {
    currency: getCryptoCurrencyById("concordium_testnet"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Concordium",
    },
    dependencies: [],
  },
  "Concordium_(Testnet)": {
    currency: getCryptoCurrencyById("concordium_testnet"),
    appQuery: {
      model: getSpeculosModel(),
      appName: "Concordium",
    },
    dependencies: [],
  },
};

// Resolves DeviceParams from the Provider 1 catalog (app version + firmware) and
// the spec's model. The app binary path is deterministic via conventionalAppSubpath,
// so we no longer scan COINAPPS — for local Docker we only verify the expected
// .elf is present on disk (COINAPPS is still mounted into the container).
/** The test suite asking for a device, and the API port to reuse on a local Speculos. */
export type StartSpeculosOptions = {
  readonly suite: string;
  readonly apiPort?: number;
  /** The app catalog file; E2E_NANO_APP_VERSION_PATH otherwise. */
  readonly nanoAppCatalogPath?: string;
};

export async function startSpeculos(
  testName: string,
  spec: Specs[keyof Specs],
  { suite, apiPort, nanoAppCatalogPath }: StartSpeculosOptions,
): Promise<SpeculosDevice | undefined> {
  log("engine", `test ${testName}`);

  const { SEED, COINAPPS } = process.env;
  invariant(SEED, "SEED is not set");

  const { appQuery, onSpeculosDeviceCreated } = spec;
  const { model } = appQuery;
  const firmware = appQuery.firmware ?? (await getDeviceFirmwareVersion(model));

  const catalog = await getNanoAppCatalogMap(
    nanoAppCatalogPath ?? getEnv("E2E_NANO_APP_VERSION_PATH"),
  );

  const displayName = spec.currency?.managerAppName || appQuery.appName;
  const appVersion = appQuery.appVersion ?? catalog.get(displayName)?.version;
  invariant(appVersion, "%s: no app version found in catalog for %s", testName, displayName);
  const appProvider = appQuery.appVersion ? undefined : catalog.get(displayName)?.provider;

  const appName = spec.currency ? spec.currency.managerAppName : appQuery.appName;
  const dependencies = spec.dependencies?.map(dep => {
    const appVersion = dep.appVersion ?? catalog.get(dep.name)?.version;
    invariant(appVersion, "%s: no dependency version found in catalog for %s", testName, dep.name);
    const provider = dep.appVersion ? undefined : catalog.get(dep.name)?.provider;
    return { name: dep.name, appVersion, provider };
  });
  if (!isSpeculosRemote) {
    invariant(COINAPPS, "COINAPPS is not set");
    const assertElfExists = (options: AppBinaryOptions) => {
      const { name, version } = options;
      const fullPath = path.join(COINAPPS, conventionalAppSubpath(model, firmware, name, version));
      invariant(existsSync(fullPath), "%s: app binary not found at %s", testName, fullPath);
    };
    assertElfExists({ name: appName, version: appVersion });
    dependencies?.forEach(dep => {
      assertElfExists({ name: dep.name, version: dep.appVersion });
    });
  }

  const deviceParams = {
    model,
    firmware,
    appName,
    appVersion: appVersion,
    seed: SEED,
    coinapps: COINAPPS ?? "",
    dependencies,
    // e2e suites need the Speculos production PKI flag (`-p`).
    pki: true,
    onSpeculosDeviceCreated,
  };

  log("engine", `test ${testName} will use ${appName} ${appVersion} on ${model} ${firmware}`);

  try {
    if (isSpeculosRemote) {
      const device = await createSpeculosDeviceCI(deviceParams, suite);
      return device && { ...device, appProvider };
    }
    const device = await createSpeculosDevice(deviceParams, 3, apiPort);
    invariant(device.ports.apiPort, "[E2E] Speculos apiPort is not defined");
    registerSpeculosScreen(device.id, {
      web: { url: `${getSpeculosAddress()}:${device.ports.apiPort}` },
      vnc: { kind: "tcp", port: device.ports.vncPort, password: SPECULOS_VNC_PASSWORD },
    });
    return {
      id: device.id,
      port: device.ports.apiPort,
      appName,
      appVersion: appVersion!,
      appProvider,
      dependencies,
    };
  } catch (e: unknown) {
    console.error(sanitizeError(e));
    log("engine", `test ${testName} failed with ${String(e)}`);
    throw sanitizeError(e);
  }
}

/** Resolves to whether the release was confirmed. */
export async function stopSpeculos(deviceId: string | undefined): Promise<boolean> {
  if (!deviceId) return false;

  log("engine", `test ${deviceId} finished`);
  forgetSpeculosScreen(deviceId);
  if (isSpeculosRemote) {
    return releaseSpeculosDeviceCI(deviceId);
  }
  await releaseSpeculosDevice(deviceId);
  return true;
}

interface Event {
  text: string;
  x: number;
  y: number;
}

interface ResponseData {
  events: Event[];
}

export function getSpeculosAddress(): string {
  const speculosAddress = process.env.SPECULOS_ADDRESS;
  return speculosAddress || "http://127.0.0.1";
}

/** Authenticates against a protected Speculinho session; empty for any other Speculos. */
export function getSpeculosHeaders(): Record<string, string> {
  const token = process.env.SPECULOS_SESSION_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const _capturedSpeculosScreenshots = new Map<number, Buffer[]>();

export function drainSpeculosScreenshots(port: number): Buffer[] {
  const screenshots = _capturedSpeculosScreenshots.get(port) ?? [];
  _capturedSpeculosScreenshots.delete(port);
  return screenshots;
}

function isTransactionCheckPrompt(screenTexts: string): boolean {
  const texts = screenTexts.toLowerCase();
  return (
    texts.includes(DeviceLabels.ENABLE_TRANSACTION_CHECK.toLowerCase()) &&
    texts.includes(DeviceLabels.YES_ENABLE.toLowerCase())
  );
}

async function acceptTransactionCheckPrompt(screenTexts: string): Promise<boolean> {
  if (!isTouchDevice() || !isTransactionCheckPrompt(screenTexts)) return false;

  try {
    await pressAndRelease(DeviceLabels.YES_ENABLE);
    return true;
  } catch (err) {
    console.warn(`[waitFor] failed to accept the Transaction Check prompt: ${sanitizeError(err)}`);
    return false;
  }
}

/**
 * Polled by a device-screen wait after each miss: why the awaited screen can no longer come
 * (e.g. the app already reported the request failed), or null to keep waiting.
 */
export type GiveUpCheck = () => string | null;

type ScreenWaitOptions = {
  maxAttempts?: number;
  matchFullEvents?: boolean;
  giveUpWhen?: GiveUpCheck;
};

type SwapReviewOptions = Pick<ScreenWaitOptions, "giveUpWhen">;

export async function waitFor(text: string, options: ScreenWaitOptions = {}): Promise<string> {
  const { maxAttempts = SCREEN_WAIT_MAX_ATTEMPTS, matchFullEvents = false, giveUpWhen } = options;
  const port = getEnv("SPECULOS_API_PORT");
  let texts = "";
  let transactionCheckAccepted = false;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    texts = await fetchCurrentScreenTexts(port);

    if (texts.toLowerCase().includes(text.toLowerCase())) {
      return texts;
    }

    const giveUpReason = giveUpWhen?.();
    if (giveUpReason) {
      throw new Error(
        `Stopped waiting for "${text}" on device screen after ${attempt + 1} attempts: ` +
          `${giveUpReason}. Last screen text: "${texts}"`,
      );
    }

    if (!transactionCheckAccepted) {
      transactionCheckAccepted = await acceptTransactionCheckPrompt(texts);
    }

    await sleep(SCREEN_POLL_INTERVAL_MS);
  }

  if (matchFullEvents) {
    try {
      const allEvents = (await fetchAllEvents(port)).join(" ");
      const shot = await takeScreenshot(port);
      const shotSummary = shot ? `${shot.length} bytes` : "unreachable";
      console.warn(
        `[waitFor] "${text}" not matched after ${maxAttempts} polls on port ${port}. ` +
          `currentscreenonly=true => "${texts}" | currentscreenonly=false => "${allEvents}" | ` +
          `screenshot(${port}) => ${shotSummary}`,
      );
    } catch (err) {
      console.warn(`[waitFor] failed to dump diagnostics on port ${port}: ${sanitizeError(err)}`);
    }
  }

  throw new Error(
    `Text "${text}" not found on device screen after ${maxAttempts} attempts. Last screen text: "${texts}"`,
  );
}

/**
 * Text of an app's idle screen. Button devices read "<app> app is ready"; touch devices show the
 * app name over "This app enables signing transactions on the <app> network".
 */
function appReadyLabel(appName: string): string {
  return isTouchDevice()
    ? `This app enables signing transactions on the ${appName} network`
    : `${appName} app is ready`;
}

/**
 * Status pages an app draws after answering a command, before it redraws its idle screen.
 */
const STATUS_SCREEN_LABELS = [DeviceLabels.ADDRESS_VERIFIED].map(label => label.toLowerCase());

/**
 * The firmware times a status page at 3s, but Speculos on touch models runs it past 5s on CI
 * (LIVE-37792), so the bound sits well above both.
 */
const STATUS_SCREEN_MAX_ATTEMPTS = Math.ceil(15_000 / SCREEN_POLL_INTERVAL_MS);

/**
 * Waits for the device to return to its app-ready screen after a status page
 * that answers a command and then draws its own screen -- during that
 * window, the app's own APDU loop can drop an incoming command instead of
 * queuing it (LIVE-37178). Polls spent on the status page don't count
 * against maxAttempts (9 x the 500ms poll interval = 4.5s), which covers
 * only the screens around it: the status page may not be drawn yet when
 * polling starts, so it can't be waited out up front.
 */
export async function waitForAppReady(speculosApp: AppInfos, maxAttempts = 9): Promise<string> {
  const port = getEnv("SPECULOS_API_PORT");
  const readyLabel = appReadyLabel(speculosApp.name);
  let texts = "";
  let attempts = 0;
  let statusPolls = 0;

  while (attempts < maxAttempts) {
    texts = await fetchCurrentScreenTexts(port);
    const screen = texts.toLowerCase();
    if (screen.includes(readyLabel.toLowerCase())) return texts;

    const onStatusScreen = STATUS_SCREEN_LABELS.some(label => screen.includes(label));
    if (onStatusScreen && statusPolls < STATUS_SCREEN_MAX_ATTEMPTS) statusPolls++;
    else attempts++;
    await sleep(SCREEN_POLL_INTERVAL_MS);
  }

  throw new Error(
    `Text "${readyLabel}" not found on device screen after ${attempts + statusPolls} attempts. Last screen text: "${texts}"`,
  );
}

const SWAP_INIT_STALL_HINT =
  `\nHint: The device Exchange app is ready but Ledger Live never ` +
  `delivered the swap payload, so "Review transaction" was never reached.\nSee the ` +
  `"⚠️ Swap-init error" attachment.`;

/**
 * The Exchange app's idle screen: "Exchange app is ready" on Nano S Plus and X, "Exchange is ready"
 * on Nano S, and the app description on touch devices.
 */
const EXCHANGE_IDLE_SCREEN = /exchange (app )?is ready|this app enables swapping/i;

function isExchangeAppReadyStall(screenText: string): boolean {
  return EXCHANGE_IDLE_SCREEN.test(screenText);
}

export async function waitForReviewTransaction(options: ScreenWaitOptions = {}): Promise<void> {
  try {
    await waitFor(DeviceLabels.REVIEW_TRANSACTION, options);
  } catch (error) {
    if (error instanceof Error && isExchangeAppReadyStall(error.message)) {
      error.message += SWAP_INIT_STALL_HINT;
    }
    throw error;
  }
}

export async function fetchCurrentScreenTexts(speculosApiPort: number): Promise<string> {
  const speculosAddress = getSpeculosAddress();
  const headers = getSpeculosHeaders();
  const response = await retryAxiosRequest(() =>
    axios.get<ResponseData>(
      `${speculosAddress}:${speculosApiPort}/events?stream=false&currentscreenonly=true`,
      { headers },
    ),
  );
  return response.data.events.map(event => event.text).join(" ");
}

export async function getDeviceLabelCoordinates(
  label: string,
  speculosApiPort: number,
): Promise<{ x: number; y: number }> {
  const speculosAddress = getSpeculosAddress();
  const headers = getSpeculosHeaders();
  const response = await retryAxiosRequest(() =>
    axios.get<ResponseData>(
      `${speculosAddress}:${speculosApiPort}/events?stream=false&currentscreenonly=true`,
      { headers },
    ),
  );
  const event = response.data.events.find(e => e.text === label);

  if (!event) {
    throw new Error(`Label "${label}" not found in screen events`);
  }

  return { x: event.x, y: event.y };
}

async function pressFirstLabelFoundOnScreen(labels: string[]): Promise<string> {
  const speculosApiPort = getEnv("SPECULOS_API_PORT");
  const speculosAddress = getSpeculosAddress();
  const headers = getSpeculosHeaders();
  const response = await retryAxiosRequest(() =>
    axios.get<ResponseData>(
      `${speculosAddress}:${speculosApiPort}/events?stream=false&currentscreenonly=true`,
      { headers },
    ),
  );

  for (const label of labels) {
    const action = response.data.events.find(e =>
      e.text.toLowerCase().startsWith(label.toLowerCase()),
    );
    if (action) {
      await pressAndRelease(action.text, { x: action.x, y: action.y });
      return action.text;
    }
  }

  const shown = response.data.events.map(e => e.text).join(" | ");
  throw new Error(`No action among [${labels.join(", ")}] on screen. It showed: ${shown}`);
}

export async function fetchAllEvents(speculosApiPort: number): Promise<string[]> {
  const speculosAddress = getSpeculosAddress();
  const headers = getSpeculosHeaders();
  const response = await retryAxiosRequest(() =>
    axios.get<ResponseData>(
      `${speculosAddress}:${speculosApiPort}/events?stream=false&currentscreenonly=false`,
      { headers },
    ),
  );
  return response.data.events.map(event => event.text);
}

/** Clears the screen events recorded so far, so the next review is checked against its own pages only. */
export async function resetSpeculosEvents(port?: number): Promise<void> {
  const speculosAddress = getSpeculosAddress();
  const headers = getSpeculosHeaders();
  // The device controllers that sign read the same port.
  const speculosApiPort = port ?? getEnv("SPECULOS_API_PORT");
  await retryAxiosRequest(() =>
    axios.delete(`${speculosAddress}:${speculosApiPort}/events`, {
      headers,
    }),
  );
}

export const pressUntilTextFound = withDeviceController(
  ({ getButtonsController }) =>
    async (targetText: string, strictMatch: boolean = false): Promise<string[]> => {
      const maxAttempts = 30;
      const speculosApiPort = getEnv("SPECULOS_API_PORT");
      const buttons = getButtonsController();
      const seenScreens = new Set<string>();
      const portScreenshots = _capturedSpeculosScreenshots.get(speculosApiPort) ?? [];
      _capturedSpeculosScreenshots.set(speculosApiPort, portScreenshots);

      for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const texts = await fetchCurrentScreenTexts(speculosApiPort);
        const isMatch = strictMatch
          ? texts === targetText
          : texts.toLowerCase().includes(targetText.toLowerCase());

        if (!seenScreens.has(texts)) {
          seenScreens.add(texts);
          const screenshot = await takeScreenshot(speculosApiPort);
          if (screenshot) portScreenshots.push(screenshot);
        }

        if (isMatch) {
          return await fetchAllEvents(speculosApiPort);
        }

        if (isTouchDevice()) {
          await swipeRight();
        } else {
          await buttons.right();
        }
        await sleep(200);
      }

      const screensLog = [...seenScreens].map((s, i) => `[${i + 1}] "${s}"`).join(" → ");
      throw new Error(
        `ElementNotFoundException: Element with text "${targetText}" not found on speculos screen. Screens observed during navigation (${seenScreens.size} unique): ${screensLog}`,
      );
    },
);

export function containsSubstringInEvent(targetString: string, events: string[]): boolean {
  const concatenatedEvents = events.join("");

  let result = concatenatedEvents.includes(targetString);

  if (!result) {
    const regexPattern = targetString.split("").join(".*?");
    const regex = new RegExp(regexPattern, "s");
    result = regex.test(concatenatedEvents);
  }

  return result;
}

type SpeculosEventsOptions = { substring: string; events: string[]; message?: string };

function formatSpeculosEventsFailure(options: Required<SpeculosEventsOptions>): string {
  const { message, substring, events } = options;
  let formattedEvents = events.join("\n  ");
  const maxLength = 1000;
  if (formattedEvents.length > maxLength) {
    formattedEvents = `${formattedEvents.slice(0, maxLength)}...\n  (truncated, ${events.length} total events)`;
  }
  return `${message}. Expected events to contain "${substring}". Events:\n\n  ${formattedEvents}`;
}

export function expectSpeculosEventsContain(options: SpeculosEventsOptions) {
  const { substring, events, message = "Speculos events validation failed" } = options;
  if (containsSubstringInEvent(substring, events) !== true) {
    throw new Error(formatSpeculosEventsFailure({ message, substring, events }));
  }
}

/**
 * Strict counterpart to {@link expectSpeculosEventsContain}: matches literally across the
 * concatenated screens, without the character-interleaving fallback. Use for short needles
 * such as a token ticker, where that fallback ("W.*?G.*?N.*?K") matches almost any screen.
 */
export function expectSpeculosEventsContainExactly(options: SpeculosEventsOptions) {
  const { substring, events, message = "Speculos events validation failed" } = options;
  if (!events.join("").includes(substring)) {
    throw new Error(formatSpeculosEventsFailure({ message, substring, events }));
  }
}

/** Asserts memo/tag appears on Speculos screens when the tx includes one. */
export function expectMemoTagInEvents(tx: Transaction, events: string[]) {
  if (!tx.memoTag || tx.memoTag === "noTag") {
    return;
  }
  expectSpeculosEventsContain({ substring: tx.memoTag, events });
}

export async function takeScreenshot(port?: number): Promise<Buffer | undefined> {
  const speculosAddress = getSpeculosAddress();
  const headers = getSpeculosHeaders();
  const speculosApiPort = port ?? getEnv("SPECULOS_API_PORT");
  try {
    const response = await retryAxiosRequest(() =>
      axios.get(`${speculosAddress}:${speculosApiPort}/screenshot`, {
        headers,
        responseType: "arraybuffer",
      }),
    );
    return response.data;
  } catch (error) {
    console.error("Error downloading speculos screenshot:", sanitizeError(error));
  }
}

export const removeMemberLedgerSync = withDeviceController(
  ({ getButtonsController }) =>
    async () => {
      const buttons = getButtonsController();
      await waitFor(DeviceLabels.CONNECT_TO);

      if (isTouchDevice()) {
        await pressAndRelease(DeviceLabels.CONNECT);
        await waitFor(DeviceLabels.REMOVE_FROM_LEDGER_SYNC);
        await pressAndRelease(DeviceLabels.REMOVE);
        await waitFor(DeviceLabels.CONFIRM_CHANGE);
        await pressAndRelease(DeviceLabels.TAP_TO_CONTINUE);
        await waitFor(DeviceLabels.TURN_ON_SYNC);
        await pressUntilTextFound(DeviceLabels.LEDGER_WALLET_WILL_BE);
        await pressUntilTextFound(DeviceLabels.TURN_ON_SYNC);
        const turnOnSyncCoordinates = getDeviceCoordinates("turnOnSync");
        await pressAndRelease(DeviceLabels.TURN_ON_SYNC, {
          x: turnOnSyncCoordinates.x,
          y: turnOnSyncCoordinates.y,
        });
      } else {
        await pressUntilTextFound(DeviceLabels.CONNECT, true);
        await buttons.both();
        await waitFor(DeviceLabels.REMOVE_FROM_LEDGER_SYNC);
        await pressUntilTextFound(DeviceLabels.REMOVE, true);
        await buttons.both();
        await waitFor(DeviceLabels.TURN_ON_SYNC);
        await pressUntilTextFound(DeviceLabels.LEDGER_WALLET_WILL_BE);
        await pressUntilTextFound(DeviceLabels.TURN_ON_SYNC);
        await buttons.both();
      }
    },
);

export const activateLedgerSync = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();
  await waitFor(DeviceLabels.CONNECT_TO);

  if (isTouchDevice()) {
    await pressAndRelease(DeviceLabels.CONNECT);
  } else {
    await pressUntilTextFound(DeviceLabels.CONNECT_TO_LEDGER_SYNC);
    await buttons.right();
    await buttons.both();
  }
  await waitFor(DeviceLabels.TURN_ON_SYNC);
  if (isTouchDevice()) {
    const turnOnSyncCoordinates = getDeviceCoordinates("turnOnSync");
    await pressAndRelease(DeviceLabels.TURN_ON_SYNC, {
      x: turnOnSyncCoordinates.x,
      y: turnOnSyncCoordinates.y,
    });
  } else {
    await pressUntilTextFound(DeviceLabels.LEDGER_WALLET_WILL_BE);
    await pressUntilTextFound(DeviceLabels.TURN_ON_SYNC);
    await buttons.both();
  }
});

/** Refuses the Ledger Sync approval on Speculos (the screen `activateLedgerSync` approves). */
export const rejectLedgerSync = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();
  await waitFor(DeviceLabels.CONNECT_TO);

  if (isTouchDevice()) {
    await pressAndRelease(DeviceLabels.DONT_CONNECT);
  } else {
    await pressUntilTextFound(DeviceLabels.DONT_CONNECT);
    await buttons.both();
  }
});

export async function waitUntilScreenLeavesIdle(
  maxAttempts = SCREEN_WAIT_MAX_ATTEMPTS,
): Promise<void> {
  const port = getEnv("SPECULOS_API_PORT");

  const poll = async (attempt: number): Promise<void> => {
    const texts = await fetchCurrentScreenTexts(port);
    if (!texts.toLowerCase().includes("is ready")) return;
    if (attempt + 1 >= maxAttempts) {
      throw new Error(
        `Device stayed on "${texts}" after ${maxAttempts} attempts. The review never started.`,
      );
    }
    await sleep(SCREEN_POLL_INTERVAL_MS);
    await poll(attempt + 1);
  };

  await poll(0);
}

export const confirmContactAction = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();
  await waitUntilScreenLeavesIdle();
  await pressUntilTextFound(DeviceLabels.CONFIRM);

  if (isTouchDevice()) {
    await pressAndRelease(DeviceLabels.CONFIRM);
  } else {
    await buttons.both();
  }
});

export const activateExpertMode = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();

  if (isTouchDevice()) {
    await goToSettings();
    const settingsToggle1Coords = getDeviceCoordinates("settingsToggle1");
    await pressAndRelease(DeviceLabels.SETTINGS_TOGGLE_1, {
      x: settingsToggle1Coords.x,
      y: settingsToggle1Coords.y,
    });
  } else {
    await pressUntilTextFound(DeviceLabels.EXPERT_MODE);
    await buttons.both();
  }
});

export const activateContractData = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();

  await pressUntilTextFound(DeviceLabels.SETTINGS);
  await buttons.both();
  await waitFor(DeviceLabels.CONTRACT_DATA);
  await buttons.both();
});

/** Every app's idle screen reads "<app> is ready", so this matches without naming the app. */
const IDLE_SCREEN_LABEL = "is ready";

const TOUCH_SETTLE_MS = 1_000;

/**
 * Turns on the Ethereum app's "Blind signing" setting, without which the app answers `6a80` to
 * calldata it cannot describe, and ends back on the app's home screen where a review can arrive.
 *
 * A button device reports the setting's state as text and so is only pressed when it is off. A
 * touch device renders the switch as a graphic with no such text, so the tap is unconditional and
 * calling this twice on one container would turn the setting back off; every caller gets a fresh
 * container, whose NVRAM starts with it disabled.
 *
 * Menu verified against Ethereum 1.22.3 on nanos+ 1.6.1, flex, stax and nanoGen5, and against
 * Ethereum 1.16.2 on nanos 2.1.0 (app-ethereum `nanos` branch), whose menu reads "Settings".
 */
export const enableBlindSigning = withDeviceController(({ getButtonsController }) => async () => {
  const speculosApiPort = getEnv("SPECULOS_API_PORT");
  const isEnabled = async () => /Enabled/.test(await fetchCurrentScreenTexts(speculosApiPort));

  if (isTouchDevice()) {
    await goToSettings();
    await waitFor(DeviceLabels.BLIND_SIGNING);
    // The switch sits in a fixed column to the right of its row, and Blind signing is not the
    // first row, so take the column from the toggle coordinates and the row from the label.
    const { x } = getDeviceCoordinates("settingsToggle1");
    const { y } = await getDeviceLabelCoordinates(DeviceLabels.BLIND_SIGNING, speculosApiPort);
    await pressAndRelease(DeviceLabels.BLIND_SIGNING, { x, y });
    // A tap landing during the switch animation is dropped.
    await sleep(TOUCH_SETTLE_MS);
    const back = getDeviceCoordinates("arrowBack");
    await pressAndRelease(DeviceLabels.BACK, { x: back.x, y: back.y });
    // Touch home reads "<app> ... Quit app", never the Nano's "<app> is ready".
    await waitFor(DeviceLabels.QUIT_APP);
    return;
  }

  const buttons = getButtonsController();
  const isNanoS = getSpeculosModel() === DeviceModelId.nanoS;

  await pressUntilTextFound(isNanoS ? DeviceLabels.SETTINGS : DeviceLabels.APP_SETTINGS);
  await buttons.both();
  await waitFor(DeviceLabels.BLIND_SIGNING);

  if (!(await isEnabled())) {
    await buttons.both();
  }

  await pressUntilTextFound(DeviceLabels.BACK);
  await buttons.both();
  // "Back" lands on the App settings entry of the top-level menu, one step short of idle. On
  // nanos it lands on idle itself, and a left press would wrap the looping menu round to "Quit".
  if (!isNanoS) {
    await buttons.left();
  }
  // Parked in the menu the app stops answering sign APDUs, which surfaces much later as an
  // opaque transport error, so a navigation that drifted is reported here instead.
  await waitFor(IDLE_SCREEN_LABEL);
});

/**
 * The nanos Ethereum app (1.16.2) asks for blind signing on reviews the other models clear-sign:
 * the ERC-20 approves the swap flows send, every EIP-712 message, which it shows as hashes, and DEX
 * router calls its plugins cannot describe, such as 1inch v6.
 * Call it on the device that will sign, before the APDU is sent.
 */
export async function enableBlindSigningOnNanoS(): Promise<void> {
  if (getSpeculosModel() === DeviceModelId.nanoS) {
    await enableBlindSigning();
  }
}

export const goToSettings = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();

  if (isTouchDevice()) {
    const settingsCogwheelCoords = getDeviceCoordinates("settingsCogwheel");
    await pressAndRelease(DeviceLabels.SETTINGS, {
      x: settingsCogwheelCoords.x,
      y: settingsCogwheelCoords.y,
    });
  } else {
    await pressUntilTextFound(DeviceLabels.SETTINGS);
    await buttons.both();
  }
});

export const providePublicKey = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();
  await waitFor(DeviceLabels.PROVIDE_PUBLIC_KEY);
  await buttons.right();
});

type DeviceLabelsReturn = {
  delegateConfirmLabel: string;
  delegateVerifyLabel: string;
  receiveConfirmLabel: string;
  receiveVerifyLabel: string;
  sendVerifyLabel: string;
  sendConfirmLabel: string;
};

export function getDeviceLabels(appInfo: AppInfos): DeviceLabelsReturn {
  const deviceModel = getSpeculosModel();
  const deviceConfig = DEVICE_LABELS_CONFIG[deviceModel] ?? DEVICE_LABELS_CONFIG.default;

  if (!deviceConfig) {
    throw new Error(`No device configuration found for ${deviceModel}`);
  }

  const receiveVerifyLabel =
    deviceConfig.receiveVerify[appInfo.name] ?? deviceConfig.receiveVerify.default;
  const receiveConfirmLabel =
    deviceConfig.receiveConfirm[appInfo.name] ?? deviceConfig.receiveConfirm.default;
  const delegateVerifyLabel =
    deviceConfig.delegateVerify[appInfo.name] ?? deviceConfig.delegateVerify.default;
  const delegateConfirmLabel =
    deviceConfig.delegateConfirm[appInfo.name] ?? deviceConfig.delegateConfirm.default;
  const sendVerifyLabel = deviceConfig.sendVerify[appInfo.name] ?? deviceConfig.sendVerify.default;
  const sendConfirmLabel =
    deviceConfig.sendConfirm[appInfo.name] ?? deviceConfig.sendConfirm.default;

  return {
    receiveVerifyLabel,
    receiveConfirmLabel,
    delegateVerifyLabel,
    delegateConfirmLabel,
    sendVerifyLabel,
    sendConfirmLabel,
  };
}

export const expectValidAddressDevice = withDeviceController(
  ({ getButtonsController }) =>
    async (account: Account, addressDisplayed: string) => {
      const buttons = getButtonsController();
      if (account.currency === Currency.SUI_USDC) {
        await providePublicKey();
      }
      const { receiveVerifyLabel, receiveConfirmLabel } = getDeviceLabels(
        account.currency.speculosApp,
      );
      await waitFor(receiveVerifyLabel);

      if (isTouchDevice()) {
        const events = await pressUntilTextFound(receiveConfirmLabel);
        expectSpeculosEventsContain({ substring: addressDisplayed, events });
        await pressAndRelease(DeviceLabels.CONFIRM);
      } else {
        const events = await pressUntilTextFound(receiveConfirmLabel);
        expectSpeculosEventsContain({ substring: addressDisplayed, events });
        await buttons.both();
      }
    },
);

export async function signSendTransaction(tx: Transaction) {
  const currencyId = tx.accountToDebit.currency.id;
  switch (currencyId) {
    case Currency.BASE.id:
    case Currency.POL.id:
    case Currency.ETH.id:
    case Currency.ETH_USDT.id:
    case Currency.ETH_WGNK.id:
    case Currency.SEI_EVM.id:
    case Currency.BASE_AERODROME.id:
      await sendEVM(tx);
      break;
    case Currency.BTC.id:
      await sendBTC(tx);
      break;
    case Currency.DOGE.id:
    case Currency.BCH.id:
    case Currency.ZEC.id:
      await sendBTCBasedCoin(tx, currencyId);
      break;
    case Currency.DOT.id:
      await sendPolkadot(tx);
      break;
    case Currency.ALGO.id:
      await sendAlgorand(tx);
      break;
    case Currency.SOL.id:
    case Currency.SOL_GIGA.id:
      await sendSolana(tx);
      break;
    case Currency.TRX.id:
      await sendTron(tx);
      break;
    case Currency.XLM.id:
      await sendStellar(tx);
      break;
    case Currency.ATOM.id:
      await sendCosmos(tx);
      break;
    case Currency.OSMO.id:
      await sendOsmosis(tx);
      break;
    case Currency.ADA.id:
      await sendCardano(tx);
      break;
    case Currency.XRP.id:
      await sendXRP(tx);
      break;
    case Currency.APT.id:
      await sendAptos(tx);
      break;
    case Currency.KAS.id:
      await sendKaspa(tx);
      break;
    case Currency.FIL.id:
      await sendFilecoin(tx);
      break;
    case Currency.HBAR.id:
      await sendHedera();
      break;
    case Currency.SUI.id:
    case Currency.SUI_USDC.id:
      await sendSui(tx);
      break;
    case Currency.VET.id:
      await sendVechain(tx);
      break;
    case Currency.ICP.id:
      await sendInternetComputer(tx);
      break;
    case Currency.CCD_TESTNET.id:
      await sendConcordium(tx);
      break;
    case Currency.ALEO.id:
      await sendAleo(tx);
      break;
    case Currency.MINA.id:
      await sendMina(tx);
      break;
    case Currency.XTZ.id:
      await sendTezos(tx);
      break;
    default:
      throw new Error(`Unsupported currency: ${tx.accountToDebit.currency.ticker}`);
  }
}

export async function waitForSendReviewTransaction(
  tx: Transaction,
  maxAttempts: number = SEND_REVIEW_TRANSACTION_MAX_ATTEMPTS,
): Promise<string> {
  const { sendVerifyLabel } = getDeviceLabels(tx.accountToDebit.currency.speculosApp);
  return await waitFor(sendVerifyLabel, { maxAttempts });
}

export async function getSendEvents(
  tx: Transaction,
  verifyMaxAttempts: number = SEND_REVIEW_TRANSACTION_MAX_ATTEMPTS,
): Promise<string[]> {
  const { sendConfirmLabel } = getDeviceLabels(tx.accountToDebit.currency.speculosApp);
  await waitForSendReviewTransaction(tx, verifyMaxAttempts);
  return await pressUntilTextFound(sendConfirmLabel);
}

export async function signDelegationTransaction(delegatingAccount: Delegate) {
  const currencyName = delegatingAccount.account.currency.name;
  switch (currencyName) {
    case Account.SOL_1.currency.name:
      await delegateSolana(delegatingAccount);
      break;
    case Account.NEAR_1.currency.name:
      await delegateNear(delegatingAccount);
      break;
    case Account.ATOM_1.currency.name:
    case Account.INJ_1.currency.name:
      await delegateCosmos(delegatingAccount);
      break;
    case Account.OSMO_1.currency.name:
    case Account.BABY_1.currency.name:
      await delegateOsmosis(delegatingAccount);
      break;
    case Account.MULTIVERS_X_1.currency.name:
      await delegateMultiversX(delegatingAccount);
      break;
    case Account.ADA_1.currency.name:
      await delegateCardano();
      break;
    case Account.XTZ_1.currency.name:
      await delegateTezos(delegatingAccount);
      break;
    case Account.CELO_1.currency.name:
      await delegateCelo(delegatingAccount);
      break;
    case Account.APTOS_1.currency.name:
      await delegateAptos(delegatingAccount);
      break;
    case Account.MINA_1.currency.name:
      await delegateMina(delegatingAccount);
      break;
    case Account.SUI_1.currency.name:
      await delegateSui(delegatingAccount);
      break;
    default:
      throw new Error(`Unsupported currency: ${currencyName}`);
  }
}

export async function getDelegateEvents(delegatingAccount: Delegate): Promise<string[]> {
  const { delegateVerifyLabel, delegateConfirmLabel } = getDeviceLabels(
    delegatingAccount.account.currency.speculosApp,
  );
  await waitFor(delegateVerifyLabel);
  return await pressUntilTextFound(delegateConfirmLabel);
}

/**
 * The nanos Ethereum app (1.16.2) puts a "Blind signing" warning in front of a review it cannot
 * describe, such as the 1inch v6 router call, and ends that review on "Accept risk and send".
 * Waits for the review and steps past the warning, returning whether there was one.
 */
const waitForSwapReviewOnNanoS = withDeviceController(
  ({ getButtonsController }) =>
    async (giveUpWhen?: GiveUpCheck): Promise<boolean> => {
      const port = Number(process.env.SPECULOS_API_PORT ?? 0);
      const review = DeviceLabels.REVIEW_TRANSACTION.toLowerCase();
      const warning = DeviceLabels.BLIND_SIGNING.toLowerCase();
      for (let attempt = 0; attempt < SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS; attempt++) {
        const texts = (await fetchCurrentScreenTexts(port)).trim().toLowerCase();
        if (texts.includes(review)) return false;
        if (texts.startsWith(warning)) {
          await getButtonsController().right();
          await waitFor(DeviceLabels.REVIEW_TRANSACTION);
          return true;
        }
        if (giveUpWhen?.()) break;
        await sleep(SCREEN_POLL_INTERVAL_MS);
      }
      // Out of budget or given up: one last look, which fails with the usual diagnostics.
      await waitForReviewTransaction({ maxAttempts: 1, giveUpWhen });
      return false;
    },
);

export const verifyAmountsAndAcceptSwap = withDeviceController(
  ({ getButtonsController }) =>
    async (swap: Swap, amount: string, { giveUpWhen }: SwapReviewOptions = {}) => {
      const buttons = getButtonsController();
      let confirmLabel: DeviceLabels = DeviceLabels.SIGN_TRANSACTION;
      if (getSpeculosModel() === DeviceModelId.nanoS) {
        const blindSigned = await waitForSwapReviewOnNanoS(giveUpWhen);
        confirmLabel = blindSigned ? DeviceLabels.ACCEPT_RISK : DeviceLabels.ACCEPT_AND_SEND;
      } else {
        await waitForReviewTransaction({
          maxAttempts: SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS,
          giveUpWhen,
        });
      }
      const events = await pressUntilTextFound(confirmLabel);
      verifySwapData({ swap, events, amount });
      if (isTouchDevice()) {
        await longPressAndRelease(DeviceLabels.HOLD_TO_SIGN, 3);
      } else {
        await buttons.both();
      }
    },
);

export type PerpsDepositReview = {
  send: DeviceAmount;
  receiveTicker: string;
  provider: PerpsProvider;
};

export const acceptPerpsDeposit = withDeviceController(
  ({ getButtonsController }) =>
    async ({ send, receiveTicker, provider }: PerpsDepositReview) => {
      await waitForReviewTransaction({ maxAttempts: SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS });
      const events = await pressUntilTextFound(DeviceLabels.SIGN_TRANSACTION);
      const swapPair = `swap ${send.ticker} to ${receiveTicker}`;
      expectSpeculosEventsContainExactly({
        substring: swapPair,
        events,
        message: `Swap pair "${swapPair}" not found on the device screen`,
      });
      expectSpeculosEventsContainExactly({
        substring: provider.uiName,
        events,
        message: `Provider ${provider.uiName} not found on the device screen`,
      });
      expectDeviceAmount({ events, label: "Send", expected: send });
      if (isTouchDevice()) {
        await longPressAndRelease(DeviceLabels.HOLD_TO_SIGN, 3);
      } else {
        await getButtonsController().both();
      }
    },
);

export const verifyAmountsAndAcceptSwapForDifferentSeed = withDeviceController(
  ({ getButtonsController }) =>
    async (
      swap: Swap,
      amount: string,
      errorMessage: string | null,
      { giveUpWhen }: SwapReviewOptions = {},
    ) => {
      const buttons = getButtonsController();
      if (errorMessage === null) {
        if (isTouchDevice()) {
          await waitFor(DeviceLabels.RECEIVE_ADDRESS_DOES_NOT_BELONG, {
            maxAttempts: SCREEN_WAIT_MAX_ATTEMPTS,
            giveUpWhen,
          });
          await pressAndRelease(DeviceLabels.CONTINUE_ANYWAY);
        } else {
          await waitFor(DeviceLabels.REVIEW_TRANSACTION, {
            maxAttempts: SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS,
            giveUpWhen,
          });
          await pressUntilTextFound(DeviceLabels.RECEIVE_ADDRESS_DOES_NOT_BELONG);
          await buttons.both();
        }
      } else {
        await waitForReviewTransaction({
          maxAttempts: SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS,
          giveUpWhen,
        });
      }

      const events = await pressUntilTextFound(DeviceLabels.SIGN_TRANSACTION);
      verifySwapData({ swap, events, amount });
      if (isTouchDevice()) {
        await longPressAndRelease(DeviceLabels.HOLD_TO_SIGN, 3);
      } else {
        await buttons.both();
      }
    },
);

export const verifyAmountsAndRejectSwap = withDeviceController(
  ({ getButtonsController }) =>
    async (swap: Swap, amount: string, { giveUpWhen }: SwapReviewOptions = {}) => {
      const buttons = getButtonsController();
      await waitForReviewTransaction({
        maxAttempts: SWAP_REVIEW_TRANSACTION_MAX_ATTEMPTS,
        giveUpWhen,
      });
      let events: string[] = [];
      if (isTouchDevice()) {
        events = await pressUntilTextFound(DeviceLabels.HOLD_TO_SIGN);
      } else {
        events = await pressUntilTextFound(DeviceLabels.REJECT);
      }

      verifySwapData({ swap, events, amount });
      if (isTouchDevice()) {
        await pressAndRelease(DeviceLabels.REJECT);
        await waitFor(DeviceLabels.YES_REJECT);
        await pressAndRelease(DeviceLabels.YES_REJECT);
      } else {
        await buttons.both();
      }
    },
);

type SwapDataOptions = { swap: Swap; events: string[]; amount: string };

function verifySwapData(options: SwapDataOptions) {
  const { swap, events, amount } = options;
  const swapPair = `swap ${swap.getAccountToDebit.currency.ticker} to ${swap.getAccountToCredit.currency.ticker}`;

  if (getSpeculosModel() !== DeviceModelId.nanoS) {
    if (swap.provider && swap.provider.app && swap.provider.app !== AppInfos.EXCHANGE) {
      expectSpeculosEventsContain({
        substring: swap.provider.uiName,
        events,
        message: "Provider not found on the device screen",
      });
    } else {
      expectSpeculosEventsContain({
        substring: swapPair,
        events,
        message: "Swap pair not found on the device screen",
      });
    }
  }
  if (swap.provider?.amountAlwaysShownOnDevice !== false) {
    expectSpeculosEventsContain({
      substring: amount,
      events,
      message: `Amount ${amount} not found on the device screen`,
    });
  }
}

export const exportUfvk = withDeviceController(
  ({ getButtonsController }) =>
    async (account: Account) => {
      const buttons = getButtonsController();

      if (isTouchDevice()) {
        await pressUntilTextFound(DeviceLabels.CONFIRM);
        await pressAndRelease(DeviceLabels.CONFIRM);
      } else {
        await pressUntilTextFound(DeviceLabels.CONFIRM);
        await buttons.both();
      }
    },
);

export const shareViewKey = withDeviceController(({ getButtonsController }) => async () => {
  const buttons = getButtonsController();
  await pressUntilTextFound(DeviceLabels.CONFIRM);

  if (isTouchDevice()) {
    await pressAndRelease(DeviceLabels.CONFIRM);
  } else {
    await buttons.both();
  }
});

const OPT_IN_SCREEN_MAX_ATTEMPTS = Math.ceil(30_000 / SCREEN_POLL_INTERVAL_MS);

/**
 * Whether `label` is the screen the device settled on, giving up as soon as one of
 * `labelsShownLater` proves it was never coming.
 */
async function waitForOptInScreen(
  label: DeviceLabels,
  labelsShownLater: DeviceLabels[],
): Promise<boolean> {
  const port = getEnv("SPECULOS_API_PORT");
  const wanted = label.toLowerCase();
  const tooLate = labelsShownLater.map(shown => shown.toLowerCase());

  for (let attempt = 0; attempt < OPT_IN_SCREEN_MAX_ATTEMPTS; attempt++) {
    const texts = (await fetchCurrentScreenTexts(port)).toLowerCase();
    if (texts.includes(wanted)) return true;
    if (tooLate.some(shown => texts.includes(shown))) return false;
    await sleep(SCREEN_POLL_INTERVAL_MS);
  }
  return false;
}

export const acceptEnableTransactionCheck = withDeviceController(
  ({ getButtonsController }) =>
    async () => {
      const displayed = await waitForOptInScreen(DeviceLabels.ENABLE_TRANSACTION_CHECK, [
        DeviceLabels.REVIEW_TRANSACTION,
        DeviceLabels.BLIND_SIGNING_AHEAD,
      ]);
      if (!displayed) return;

      if (isTouchDevice()) {
        await pressAndRelease(DeviceLabels.YES_ENABLE);
        return;
      }
      await pressUntilTextFound(DeviceLabels.CONFIRM);
      await getButtonsController().both();
    },
);

const BLIND_SIGNING_WARNING_ACTIONS = [
  DeviceLabels.ACCEPT_RISK,
  DeviceLabels.CONTINUE_ANYWAY,
  DeviceLabels.CONFIRM,
];

/**
 * Clears the "Blind signing ahead" warning, which the app raises only once blind signing is
 * enabled — the second half of [[enableBlindSigning]].
 *
 * No-ops when the warning is not the current screen.
 */
export const acceptBlindSigningWarning = withDeviceController(
  ({ getButtonsController }) =>
    async () => {
      const displayed = await waitForOptInScreen(DeviceLabels.BLIND_SIGNING_AHEAD, [
        DeviceLabels.REVIEW_TRANSACTION,
      ]);
      if (!displayed) return;

      if (isTouchDevice()) {
        await pressFirstLabelFoundOnScreen(BLIND_SIGNING_WARNING_ACTIONS);
        return;
      }
      await getButtonsController().both();
    },
);

export {
  approveToken,
  approveContractTransaction,
  signTypedMessage,
  signHyperliquidMessage,
} from "./families/evm";
