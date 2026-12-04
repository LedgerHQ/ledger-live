import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";

/**
 * Store for the main Ledger Wallet app's network logs collected during e2e tests.
 * Populated by an axios interceptor (message-only, no bodies) and attached to Allure
 * reports on failure — the app-side counterpart to the desktop network log collector.
 */

/** Telemetry / CDN hosts whose start-up traffic drowns the log (QAA-1514 / QAA-1433). */
const NETWORK_NOISE_HOSTS = [
  "firebaseinstallations.googleapis.com",
  "firebaseremoteconfig.googleapis.com",
  "firebase.googleapis.com",
  "firebaselogging-pa.googleapis.com",
  "segment.io",
  "cdn.segment.com",
  "google-analytics.com",
  "googletagmanager.com",
  "datadoghq.com",
  "braze.com",
  "cdn.live.ledger.com",
  "countervalues.live.ledger.com",
  "countervalues.api.live.ledger.com",
];

const NETWORK_NOISE_ASSET_EXTENSIONS = new Set([
  "js",
  "mjs",
  "css",
  "map",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "eot",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "svg",
  "ico",
  "webp",
  "avif",
  "mp4",
  "wasm",
]);

function pathExtension(pathname: string): string {
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  const dotIndex = lastSegment.lastIndexOf(".");
  return dotIndex === -1 ? "" : lastSegment.slice(dotIndex + 1);
}

/** True when `url` is app-asset / font / telemetry / CDN start-up noise (not a real API call). */
function isNoiseNetworkUrl(url: string): boolean {
  let host = "";
  let pathname = url;
  try {
    const parsed = new URL(url);
    host = parsed.host;
    pathname = parsed.pathname;
  } catch {
    pathname = url.split(/[?#]/)[0];
  }
  const lowerPath = pathname.toLowerCase();
  if (NETWORK_NOISE_ASSET_EXTENSIONS.has(pathExtension(lowerPath))) return true;
  return NETWORK_NOISE_HOSTS.some(
    noiseHost => host === noiseHost || host.endsWith(`.${noiseHost}`),
  );
}

/** Keeps every failure; drops start-up noise that would evict real API calls from the buffer. */
export function shouldKeepNetworkLog(entry: {
  url: string;
  status?: number;
  failureText?: string;
}): boolean {
  const isFailure = (entry.status !== undefined && entry.status >= 400) || !!entry.failureText;
  return isFailure || !isNoiseNetworkUrl(entry.url);
}

export interface AppNetworkLog {
  timestamp: string;
  method: string;
  url: string;
  status?: number;
  duration?: number;
  failureText?: string;
  /** Which client issued it. `fetch` covers RTK Query, and therefore all CAL traffic. */
  transport?: "axios" | "fetch";
  /** Requests already in flight when this one started — makes fan-out visible. */
  inFlight?: number;
  /** Whether an in-app HTTP mock answered it. Absent when no mock was ever applied. */
  mocked?: boolean;
}

/** Peak concurrency and per-host counts, so a fan-out is legible without reading every entry. */
export interface AppNetworkSummary {
  total: number;
  peakInFlight: number;
  byHost: Record<string, number>;
  /** Present once an in-app HTTP mock was applied: what the mocks answered and what reached the network. */
  mocks?: AppMockSummary;
  /** What the app saw of the `httpMocks` launch argument, so a rule set that never applied can be told from one that did. */
  launchRules?: AppLaunchRulesStatus;
}

export interface AppLaunchRulesStatus {
  argKeys: string[];
  received: boolean;
  length: number;
  preset?: string;
  applied?: number;
  error?: string;
}

/** Keys are `METHOD url` with the query string, fragment and userinfo already dropped. */
export interface AppMockSummary {
  mockedTotal: number;
  passthroughTotal: number;
  mockedUrls: Record<string, number>;
  passthroughUrls: Record<string, number>;
  /** Answers the mock server gave whose request never completed, which tells a hung mock from a missed one. */
  awaitingCompletion: number;
  /** The first errors the mock server hit while answering, as text. */
  errors: string[];
}

// A single `currency.list` can issue several hundred CAL lookups, which would evict
// everything else from a smaller buffer. `getSummary()` carries the totals regardless,
// so this only needs to be large enough to keep the surrounding traffic readable.
const MAX_NETWORK_LOGS = 1500;

// Bounds the per-URL maps: a CAL fan-out is several hundred distinct URLs.
const MAX_TRACKED_URLS = 500;
const MAX_REPORTED_PASSTHROUGH_URLS = 50;
const OVERFLOW_KEY = "(other)";
const MAX_MOCK_ERRORS = 5;

const networkLogs: AppNetworkLog[] = [];
let inFlight = 0;
let peakInFlight = 0;
let total = 0;
const byHost: Record<string, number> = {};

let mockingActive = false;
let launchRules: AppLaunchRulesStatus | undefined;
const unclaimedMockMatches = new Map<string, number>();
const mockedUrls = new Map<string, number>();
const passthroughUrls = new Map<string, number>();
const mockErrors: string[] = [];

/**
 * Drop the query string, the fragment and any `user:pass@` userinfo before a URL is
 * recorded. Those are the only parts of a URL that can carry a credential, and these
 * logs end up in a CI artifact. The path is kept: it is what makes a fan-out readable,
 * and the only identifiers in it are e2e fixture addresses.
 */
function sanitizeUrl(url: string): string {
  return url.split(/[?#]/)[0].replace(/^([a-z][a-z0-9+.-]*:\/\/)[^/@]*@/i, "$1");
}

function requestKey(method: string, url: string): string {
  const clean = sanitizeUrl(url);
  let normalized = clean;
  try {
    normalized = new URL(clean).href;
  } catch {
    // relative or malformed: the sanitized string is the best key available
  }
  return `${method.toUpperCase()} ${normalized}`;
}

function bump(counts: Map<string, number>, key: string): void {
  const tracked = counts.has(key) || counts.size < MAX_TRACKED_URLS;
  const target = tracked ? key : OVERFLOW_KEY;
  counts.set(target, (counts.get(target) ?? 0) + 1);
}

function sum(counts: Map<string, number>): number {
  let total = 0;
  counts.forEach(count => (total += count));
  return total;
}

function topEntries(counts: Map<string, number>, limit: number): Record<string, number> {
  return Object.fromEntries([...counts].sort((a, b) => b[1] - a[1]).slice(0, limit));
}

/** Pairs this request with a mock answer the MSW server announced for it, if one is waiting. */
function claimMock(entry: AppNetworkLog): AppNetworkLog {
  const key = requestKey(entry.method, entry.url);
  const waiting = unclaimedMockMatches.get(key) ?? 0;
  if (waiting > 0) {
    unclaimedMockMatches.set(key, waiting - 1);
    bump(mockedUrls, key);
    return { ...entry, mocked: true };
  }
  bump(passthroughUrls, key);
  return { ...entry, mocked: false };
}

function hostOf(url: string): string {
  const match = /^[a-z]+:\/\/([^/?#]+)/i.exec(url);
  return match ? match[1] : "(relative)";
}

export const appNetworkLogStore = {
  addNetworkLog(logged: AppNetworkLog) {
    const entry = mockingActive ? claimMock(logged) : logged;
    if (!shouldKeepNetworkLog(entry)) return;
    networkLogs.unshift(entry);
    while (networkLogs.length > MAX_NETWORK_LOGS) {
      networkLogs.pop();
    }
  },

  getNetworkLogs(): AppNetworkLog[] {
    return [...networkLogs];
  },

  getSummary(): AppNetworkSummary {
    const summary: AppNetworkSummary = { total, peakInFlight, byHost: { ...byHost } };
    if (mockingActive) {
      summary.mocks = {
        mockedTotal: sum(mockedUrls),
        passthroughTotal: sum(passthroughUrls),
        mockedUrls: Object.fromEntries(mockedUrls),
        passthroughUrls: topEntries(passthroughUrls, MAX_REPORTED_PASSTHROUGH_URLS),
        awaitingCompletion: sum(unclaimedMockMatches),
        errors: [...mockErrors],
      };
    }
    if (launchRules) summary.launchRules = { ...launchRules };
    return summary;
  },

  setLaunchRulesStatus(status: AppLaunchRulesStatus) {
    launchRules = status;
  },

  /** From here on every logged request says whether a mock answered it. */
  setMockingActive() {
    mockingActive = true;
  },

  /** Called when the mock server answers a request, before that request's own log entry is written. */
  recordMockAnswer(method: string, url: string) {
    const key = requestKey(method, url);
    unclaimedMockMatches.set(key, (unclaimedMockMatches.get(key) ?? 0) + 1);
  },

  setFetchRoutedPrefixes(prefixes: readonly string[]) {
    fetchRoutedPrefixes = prefixes;
  },

  recordMockError(message: string) {
    if (mockErrors.length < MAX_MOCK_ERRORS) mockErrors.push(message);
  },

  clear() {
    networkLogs.length = 0;
    inFlight = 0;
    peakInFlight = 0;
    total = 0;
    for (const key of Object.keys(byHost)) delete byHost[key];
    unclaimedMockMatches.clear();
    mockedUrls.clear();
    passthroughUrls.clear();
    mockErrors.length = 0;
  },
};

/** Counts a request as started and returns the in-flight depth at that moment. */
function requestStarted(url: string): number {
  inFlight += 1;
  total += 1;
  peakInFlight = Math.max(peakInFlight, inFlight);
  const host = hostOf(url);
  byHost[host] = (byHost[host] ?? 0) + 1;
  return inFlight;
}

function requestFinished(): void {
  inFlight = Math.max(0, inFlight - 1);
}

type WithMetadata = InternalAxiosRequestConfig & {
  metadata?: { startTime: number; inFlight?: number; loggedByFetch?: boolean };
};

let fetchRoutedPrefixes: readonly string[] = [];

/** Axios requests to these prefixes travel through `fetch`, which records them, so axios must not record them again. */
function isFetchRouted(url: string): boolean {
  return fetchRoutedPrefixes.some(prefix => url.startsWith(prefix));
}

function toNetworkLog(
  config: WithMetadata | undefined,
  status?: number,
  failureText?: string,
): AppNetworkLog {
  const startTime = config?.metadata?.startTime ?? Date.now();
  return {
    timestamp: new Date().toISOString(),
    method: (config?.method ?? "").toUpperCase(),
    url: sanitizeUrl(`${config?.baseURL ?? ""}${config?.url ?? ""}`),
    status,
    duration: Date.now() - startTime,
    failureText,
    transport: "axios",
    inFlight: (config as WithMetadata & { metadata?: { inFlight?: number } })?.metadata?.inFlight,
  };
}

let initialized = false;

/** Register axios interceptors that record the app's network calls (message-only, no bodies). */
export function initAppNetworkLogging(): void {
  if (initialized) return;
  initialized = true;

  axios.interceptors.request.use(function (config) {
    const url = sanitizeUrl(`${config.baseURL ?? ""}${config.url ?? ""}`);
    (config as WithMetadata).metadata = isFetchRouted(url)
      ? { startTime: Date.now(), loggedByFetch: true }
      : { startTime: Date.now(), inFlight: requestStarted(url) };
    return config;
  });

  patchFetch();

  axios.interceptors.response.use(
    function (response: AxiosResponse) {
      if ((response.config as WithMetadata).metadata?.loggedByFetch) return response;
      requestFinished();
      try {
        appNetworkLogStore.addNetworkLog(
          toNetworkLog(response.config as WithMetadata, response.status),
        );
      } catch {
        // Ignore logging errors: the interceptor must never fail the network call
      }
      return response;
    },
    function (error: AxiosError) {
      if ((error.config as WithMetadata | undefined)?.metadata?.loggedByFetch) {
        return Promise.reject(error);
      }
      requestFinished();
      try {
        appNetworkLogStore.addNetworkLog(
          toNetworkLog(
            error.config as WithMetadata | undefined,
            error.response?.status,
            error.message,
          ),
        );
      } catch {
        // Ignore logging errors: the interceptor must never fail the network call
      }
      return Promise.reject(error);
    },
  );
}

/**
 * Wrap global `fetch`.
 *
 * The axios interceptors above miss every request made through RTK Query, which uses
 * `fetch` — and that includes all CAL token lookups. Until this existed, a `currency.list`
 * fan-out of ~630 requests was completely absent from the "Ledger Wallet Network Logs"
 * attachment, which made it impossible to tell a bounded fan-out from an unbounded one
 * when reading a CI artifact. Only installed under Config.DETOX, via initAppNetworkLogging.
 */
function patchFetch(): void {
  const original = globalThis.fetch;
  if (typeof original !== "function") return;

  globalThis.fetch = async function patchedFetch(input: RequestInfo | URL, init?: RequestInit) {
    const url = sanitizeUrl(
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url,
    );
    const method = (init?.method ??
      (typeof input === "object" && "method" in input ? input.method : "GET")) as string;
    const startTime = Date.now();
    const depth = requestStarted(url);

    try {
      const response = await original.call(globalThis, input as RequestInfo, init);
      appNetworkLogStore.addNetworkLog({
        timestamp: new Date().toISOString(),
        method: method.toUpperCase(),
        url,
        status: response.status,
        duration: Date.now() - startTime,
        transport: "fetch",
        inFlight: depth,
      });
      return response;
    } catch (error) {
      appNetworkLogStore.addNetworkLog({
        timestamp: new Date().toISOString(),
        method: method.toUpperCase(),
        url,
        duration: Date.now() - startTime,
        failureText: error instanceof Error ? error.message : String(error),
        transport: "fetch",
        inFlight: depth,
      });
      throw error;
    } finally {
      requestFinished();
    }
  };
}
