import { setEnv } from "@shared/env";
import "../src/live-common-set-supported-currencies";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { setCurrenciesResolver } from "@ledgerhq/ledger-wallet-framework/currencies";
import { setCryptoAssetsStore as setFrameworkCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { setRateLookup as setAssetAggregationRateLookup } from "@ledgerhq/asset-aggregation/rateLookup";
import { setRateLookup as setWalletAnalyticsRateLookup } from "@ledgerhq/wallet-analytics";
import { calculate, historyKey, inferCurrencyAPIID } from "@domain/entity-market-countervalues";
import { setRateLookup as setWalletPnlRateLookup } from "@ledgerhq/wallet-pnl";
import {
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
} from "@domain/entity-currency-crypto";

// The crypto-assets token store validates a non-empty LEDGER_CLIENT_VERSION (calApiExtra) at store
// creation; the app sets it at boot, so tests must provide one too.
setEnv("LEDGER_CLIENT_VERSION", "jest");

// The app reads the Earn backend from the build's `.env` file; tests run against production's.
process.env.EARN_API_BASE_URL ??= "https://earn.api.live.ledger.com";
import { liveConfig } from "@ledgerhq/live-common/config/sharedConfig";
LiveConfig.setConfig(liveConfig);
setCurrenciesResolver({
  getCryptoCurrencyById,
  findCryptoCurrencyById,
  findCryptoCurrencyByScheme,
  listCryptoCurrencies,
  hasCryptoCurrencyId,
});
setFrameworkCryptoAssetsStore({
  findTokenById: () => Promise.resolve(undefined),
  findTokenByAddressInCurrency: () => Promise.resolve(undefined),
  getTokensSyncHash: () => Promise.resolve(""),
});

setAssetAggregationRateLookup({ calculate });
setWalletAnalyticsRateLookup({ calculate });
setWalletPnlRateLookup({ calculate, historyKey, currencyApiId: inferCurrencyAPIID });
import "@jest/globals";
import "@testing-library/jest-dom";
import { configure } from "@testing-library/react";
import { server } from "./server";
import { closeOpenMessagePorts } from "./messagePorts";
import { EventEmitter } from "events";

// testing-library defaults `waitFor`/`findBy*` to 1s. Suites that mount large trees (Default,
// OnboardModal) exceed that on CI, where jest runs one worker per core: the element does show up,
// just later than 1s. Kept well below `testTimeout` so a genuine miss still reports the query error
// rather than a bare jest timeout.
configure({ asyncUtilTimeout: 5_000 });

// Disable max listeners warning for MSW (known issue with multiple tests)
EventEmitter.defaultMaxListeners = 0;

jest.mock("framer-motion", () => {
  const originalModule = jest.requireActual("framer-motion");
  const overridenModule = jest.requireActual("./mocks/framerMotion.tsx");

  return {
    ...originalModule,
    ...overridenModule,
  };
});

global.setImmediate = global.setImmediate || ((fn, ...args) => global.setTimeout(fn, 0, ...args));
global.clearImmediate = global.clearImmediate || (id => global.clearTimeout(id));

class ResizeObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserver;

beforeAll(() =>
  server.listen({
    onUnhandledRequest: "bypass",
  }),
);
afterEach(() => {
  server.resetHandlers();
  jest.clearAllTimers();
});
afterAll(() => {
  server.close();
  closeOpenMessagePorts();
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

jest.mock("@ledgerhq/react-ui/assets/fonts", () => ({}));

jest.mock("@braze/web-sdk", () => require("tests/mocks/brazeWebSdk").getBrazeWebSdkJestMock());

class WorkerMock {
  constructor(stringUrl) {
    this.url = stringUrl;
    this.onmessage = () => {};
  }
  postMessage(msg) {
    console.log("Message posted to worker:", msg);
    this.onmessage({ data: "mock response" });
  }
  terminate() {
    console.log("Worker terminated");
  }
}

global.Worker = WorkerMock;

global.IntersectionObserver = class IntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {
    this.callback([{ isIntersecting: true }]);
  }
  unobserve() {}
  disconnect() {}
};

jest.mock("src/renderer/analytics/segment", () => ({
  setAnalyticsFeatureFlagMethod: jest.fn(),
  updateIdentify: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("src/renderer/analytics/originFlow", () => ({
  getOriginFlow: jest.fn(() => ""),
  setOriginFlow: jest.fn(),
}));

if (!globalThis.Buffer) {
  // Note: this polyfill depends on the patch buffer@6.0.3 which adds the Uint8
  // subarray logic. It's the same as in ledger-live-mobile
  // Furthermore, importing 'buffer' gets translated to 'node:buffer' so we're
  // using a relative path here
  const { Buffer } = require("../node_modules/buffer");
  Object.defineProperty(globalThis, "Buffer", { value: Buffer });
} else {
  // jsdom defines a global Buffer
  if (!(globalThis.Buffer.prototype instanceof Uint8Array)) {
    // jsdom does not define Buffer as an instance of Uint8Array, so we need to set it
    Object.setPrototypeOf(globalThis.Buffer.prototype, Uint8Array.prototype);
  }
}

jest.mock("@ledgerhq/device-transport-kit-web-hid");

jest.mock("react-redux", () => {
  const actual = jest.requireActual("react-redux");
  const withTypesSupport = hook => {
    const mockedHook = (...args) => hook(...args);
    mockedHook.withTypes = () => mockedHook;
    return mockedHook;
  };
  return {
    ...actual,
    useDispatch: withTypesSupport(actual.useDispatch),
    useSelector: withTypesSupport(actual.useSelector),
    useStore: withTypesSupport(actual.useStore),
  };
});

/*
 * Console output is silenced by default to keep the test output readable.
 * Call `enableConsole()` while writing/debugging a test, `disableConsole()`
 * to silence again. Test failures still surface via Jest's reporter.
 */
/* eslint-disable no-console */
const CONSOLE_METHODS = ["error", "warn", "log", "info", "debug"];
const ORIGINAL_CONSOLE = Object.fromEntries(
  CONSOLE_METHODS.map(m => [m, console[m].bind(console)]),
);
const noop = () => {};

global.disableConsole = () => CONSOLE_METHODS.forEach(m => (console[m] = noop));
global.enableConsole = () => CONSOLE_METHODS.forEach(m => (console[m] = ORIGINAL_CONSOLE[m]));

global.disableConsole();

if (process.env.PID_LOG) {
  const workerState = require("os");
  workerState.heapProbe ??= {
    files: 0,
    gcPauseTotalMs: require("vm").runInThisContext(`(perfHooks => {
      let total = 0;
      new perfHooks.PerformanceObserver(list => {
        for (const entry of list.getEntries()) total += entry.duration;
      }).observe({ entryTypes: ["gc"] });
      return () => total;
    })`)(require("perf_hooks")),
    lastGcMs: 0,
    lastCpu: process.cpuUsage(),
    lastWall: process.hrtime.bigint(),
  };
  afterAll(() => {
    const probe = workerState.heapProbe;
    probe.files += 1;
    const toMb = bytes => Math.round(bytes / 2 ** 20);
    const gcMs = probe.gcPauseTotalMs() - probe.lastGcMs;
    const cpu = process.cpuUsage(probe.lastCpu);
    const cpuMs = (cpu.user + cpu.system) / 1000;
    const wallMs = Number(process.hrtime.bigint() - probe.lastWall) / 1e6;
    const beforeGc = toMb(process.memoryUsage().heapUsed);
    let afterGc = "-";
    if (probe.files % 10 === 1) {
      require("v8").setFlagsFromString("--expose-gc");
      require("vm").runInNewContext("gc")();
      afterGc = toMb(process.memoryUsage().heapUsed);
    }
    require("fs").appendFileSync(
      process.env.PID_LOG,
      `${process.pid} ${probe.files} ${beforeGc} ${afterGc} ${Math.round(gcMs)} ${Math.round(cpuMs)} ${Math.round(wallMs)} ${require("path").relative(process.cwd(), expect.getState().testPath)}\n`,
    );
    probe.lastGcMs = probe.gcPauseTotalMs();
    probe.lastCpu = process.cpuUsage();
    probe.lastWall = process.hrtime.bigint();
  });
}
