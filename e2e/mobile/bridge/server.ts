import { Server } from "ws";
import path from "path";
import fs from "fs";
import net from "net";
import type { IncomingMessage } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import merge from "lodash/merge";

import type { Contact } from "@domain/entity-contact";
import type {
  HttpMockRule,
  MessageData,
  OverrideFeatureFlagPayload,
  ServerData,
} from "@ledgerhq/live-e2e-shared/bridge/types";
import type { FeatureId, PartialFeatures } from "@shared/feature-flags";
import { FeatureIdSchema } from "@shared/feature-flags";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { log as detoxLog } from "detox";
import { getSpeculosModel } from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { v4 as uuid } from "uuid";
import { TIMEOUT } from "@e2e/utils/timeouts";
import { withTimeout } from "@e2e/utils/withTimeout";

/** The base navigator name used in the app's navigation structure. Declared here to avoid dependency on app src. */
const NAVIGATOR_NAME_BASE = "Base";

/** Round-trip to the app over the bridge. Exported so a caller can bound a bridge call from outside. */
export const BRIDGE_RESPONSE_TIMEOUT = TIMEOUT.medium;

export async function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer({ allowHalfOpen: false });

    server.on("listening", () => {
      const address = server.address();
      if (address && typeof address !== "string") {
        const port: number = address.port;
        server.close(() => {
          resolve(port);
        });
      } else {
        log("Unable to determine port. Selecting default");
        resolve(8099);
      }
    });

    server.on("error", err => {
      reject(err);
    });

    server.listen(0);
  });
}

function uniqueId(): string {
  return uuid();
}

function isFeatureId(key: string): key is FeatureId {
  return FeatureIdSchema.safeParse(key).success;
}

function hasBridgeToken(url: string | undefined, token: string): boolean {
  const received = Buffer.from(
    new URL(url ?? "/", "ws://localhost").searchParams.get("token") ?? "",
  );
  const expected = Buffer.from(token);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

/**
 * Starts the bridge and returns the secret the app must connect with, passed to it as a launch arg.
 */
export function init(port = 8099, onConnection?: () => void): string {
  const token = randomBytes(32).toString("hex");
  webSocket.wss = new Server({
    port,
    verifyClient: ({ req }: { req: IncomingMessage }) => hasBridgeToken(req.url, token),
  });
  webSocket.messages = {};
  log(`Start listening on localhost:${port}`);

  webSocket.wss.on("connection", ws => {
    log(`Client connected`);
    if (onConnection) onConnection();
    webSocket.ws?.close();
    webSocket.ws = ws;
    ws.on("message", onMessage);
    ws.on("close", () => {
      log("Client disconnected");
      webSocket.ws = undefined;
    });
    if (Object.keys(webSocket.messages).length !== 0) {
      log(`Sending unsent messages`);
      Object.values(webSocket.messages).forEach(message => {
        postMessage(message);
      });
    }
  });
  return token;
}

export async function close(): Promise<void> {
  if (webSocket.ws) {
    webSocket.ws.removeAllListeners();
    webSocket.ws.close();
    webSocket.ws = undefined;
  }

  const wss = webSocket.wss;
  if (wss) {
    wss.clients.forEach(client => {
      client.removeAllListeners();
      client.terminate();
    });

    await withTimeout({
      operation: new Promise<void>((resolve, reject) => {
        wss.close(error => {
          if (webSocket.wss === wss) {
            webSocket.wss = undefined;
          }
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
      timeoutMs: TIMEOUT.small,
      label: "closeBridge",
      rethrow: false,
    });
  }
  webSocket.messages = {};

  if (global.pendingCallbacks) {
    global.pendingCallbacks.clear();
  }
}

export async function loadConfig(fileName: string, agreed: true = true): Promise<void> {
  if (agreed) {
    await acceptTerms();
  }

  const f = fs.readFileSync(path.resolve("userdata", `${fileName}.json`), "utf8");

  const { data } = JSON.parse(f.toString());

  const defaultSettings = { shareAnalytics: false, hasSeenAnalyticsOptInPrompt: true };
  const settings = merge(defaultSettings, data.settings || {});
  postMessage({ type: "importSettings", id: uniqueId(), payload: settings });

  await navigate(NAVIGATOR_NAME_BASE);

  if (data.accounts?.length) {
    postMessage({ type: "importAccounts", id: uniqueId(), payload: data.accounts });
  }

  // Written by LedgerSyncCliHelper.saveTrustchainToUserdata, so the app boots already a member
  // of the trustchain the CLI created and skips the in-app activation flow.
  if (data.trustchain) {
    postMessage({ type: "importTrustchain", id: uniqueId(), payload: data.trustchain });
  }

  if (data.postOnboarding) {
    postMessage({ type: "importPostOnboarding", id: uniqueId(), payload: data.postOnboarding });
  }

  if (data.payCard) {
    postMessage({ type: "importPayCard", id: uniqueId(), payload: data.payCard });
  }

  if (data.receiveVerifyHint) {
    postMessage({
      type: "importReceiveVerifyHint",
      id: uniqueId(),
      payload: data.receiveVerifyHint,
    });
  }

  if (data.featureFlags?.overrides) {
    await setFeatureFlags(data.featureFlags.overrides);
  }
}

export async function setFeatureFlags(flags: PartialFeatures) {
  for (const id in flags) {
    if (isFeatureId(id)) {
      setFeatureFlag({ id, value: flags[id] });
    }
  }
  await getFlags();
}

export function setFeatureFlag(flag: OverrideFeatureFlagPayload) {
  postMessage({ type: "overrideFeatureFlag", id: uniqueId(), payload: flag });
}

export async function importContacts(contacts: Contact[]) {
  await fetchData({ message: { type: "importContacts", id: uniqueId(), payload: contacts } });
}

/** Replaces the app's coin-config overrides (deep-merged over its default and remote config). */
export async function overrideLiveConfig(payload: Record<string, unknown>) {
  await postAndAwaitAck({ type: "overrideLiveConfig", id: uniqueId(), payload });
}

/**
 * Replaces the app's in-app HTTP mocks. Needs an e2e build that includes them; requests no rule
 * matches reach the network untouched, and an empty list removes every mock.
 */
export async function setHttpMocks(rules: HttpMockRule[]) {
  await postAndAwaitAck({ type: "setHttpMocks", id: uniqueId(), payload: rules });
}

/** Replaces the user id the app generated on a fresh install, e.g. to share it with a Manager API lookup. */
export async function overrideUserId(userId: string) {
  await postAndAwaitAck({ type: "overrideUserId", id: uniqueId(), payload: userId });
}

export async function importLocalManifests(manifests: LiveAppManifest[]) {
  const importedIds = await fetchData({
    message: { type: "importLocalManifests", id: uniqueId(), payload: manifests },
  });
  if (!importedIds) {
    throw new Error(
      "importLocalManifests: the app did not confirm the import, is the installed e2e build older than this bridge message?",
    );
  }
}

async function navigate(name: string) {
  postMessage({
    type: "navigate",
    id: uniqueId(),
    payload: name,
  });
}

export async function swapSetup() {
  if (!process.env.SWAP_API_BASE) {
    console.warn("[swapSetup] SWAP_API_BASE env var is not set, will use client-side default");
  }
  return fetchData({
    message: { type: "swapSetup", id: uniqueId(), swapApiBase: process.env.SWAP_API_BASE },
  });
}

export async function waitSwapReady() {
  return fetchData({
    message: { type: "waitSwapReady", id: uniqueId() },
    timeout: TIMEOUT.xlarge,
    correlationKey: "waitSwapReady",
  });
}

export async function waitEarnReady() {
  return fetchData({
    message: { type: "waitEarnReady", id: uniqueId() },
    timeout: TIMEOUT.xlarge,
    correlationKey: "waitEarnReady",
  });
}

export async function getLogs() {
  return fetchData({ message: { type: "getLogs", id: uniqueId() } });
}

export async function getFlags() {
  return fetchData({ message: { type: "getFlags", id: uniqueId() } });
}

export async function getEnvs() {
  return fetchData({ message: { type: "getEnvs", id: uniqueId() } });
}

/** Last Buy/Sell handoff URL (`goToManifest` + `goToURL`) seen by the app, or "" if none yet. */
export async function getPtxHandoff() {
  return fetchData({ message: { type: "getPtxHandoff", id: uniqueId() } });
}

type FetchDataOptions = {
  message: MessageData;
  timeout?: number;
  correlationKey?: string;
};

async function fetchData(options: FetchDataOptions): Promise<string> {
  const { message, timeout = BRIDGE_RESPONSE_TIMEOUT, correlationKey = message.id } = options;
  return new Promise<string>(resolve => {
    postMessage(message);
    const timeoutId = setTimeout(() => {
      global.pendingCallbacks?.delete(correlationKey);
      delete webSocket.messages[message.id];
      console.warn(`Timeout while waiting for ${message.type}`);
      resolve("");
    }, timeout);

    global.pendingCallbacks.set(correlationKey, {
      callback: (data: string) => {
        clearTimeout(timeoutId);
        global.pendingCallbacks?.delete(correlationKey);
        resolve(data);
      },
    });
  });
}

const ackKey = (id: string) => `ack:${id}`;

function postAndAwaitAck(message: MessageData, timeout = BRIDGE_RESPONSE_TIMEOUT): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      global.pendingCallbacks.delete(ackKey(message.id));
      delete webSocket.messages[message.id];
      reject(new Error(`The app didn't acknowledge ${message.type} within ${timeout}ms`));
    }, timeout);

    global.pendingCallbacks.set(ackKey(message.id), {
      callback: () => {
        clearTimeout(timeoutId);
        resolve();
      },
    });
    postMessage(message);
  });
}

export async function addKnownSpeculos(address: string) {
  postMessage({
    type: "addKnownSpeculos",
    id: uniqueId(),
    payload: JSON.stringify({
      address,
      model: getSpeculosModel(),
      sessionToken: process.env.SPECULOS_SESSION_TOKEN,
    }),
  });
}

export async function removeKnownSpeculos(address: string) {
  postMessage({ type: "removeKnownSpeculos", id: uniqueId(), payload: address });
}

type ResolvePendingOptions = {
  key: string;
  payload: string;
};

/** Resolve the bridge call waiting on `key`, if any. */
function resolvePending(options: ResolvePendingOptions) {
  const { key, payload } = options;
  const pending = global.pendingCallbacks?.get(key);
  if (!pending) return;
  global.pendingCallbacks.delete(key);
  pending.callback(payload);
}

function onMessage(messageStr: string) {
  const msg: ServerData = JSON.parse(messageStr);
  log(`Message received ${msg.type}`);

  switch (msg.type) {
    case "ACK":
      log(`${msg.id}`);
      delete webSocket.messages[msg.id];
      resolvePending({ key: ackKey(msg.id), payload: "" });
      break;
    case "walletAPIResponse":
      webSocket.e2eBridgeServer.next(msg);
      break;
    case "appLogs":
    case "ptxHandoff":
    case "appFlags":
    case "appEnvs":
    case "contactsImported":
    case "localManifestsImported":
      resolvePending({ key: msg.id, payload: msg.payload });
      break;
    case "swapSetupDone":
      resolvePending({ key: msg.id, payload: "swapSetup done" });
      break;
    case "swapLiveAppReady":
      resolvePending({ key: "waitSwapReady", payload: "Swap Live App is ready" });
      break;
    case "earnLiveAppReady":
      resolvePending({ key: "waitEarnReady", payload: "Earn Live App is ready" });
      break;
    case "appFile":
      try {
        const { fileName, fileContent }: { fileName: string; fileContent: string } = JSON.parse(
          msg.payload,
        );
        const artifactsDir = path.resolve(__dirname, "../artifacts");
        if (!fs.existsSync(artifactsDir)) {
          fs.mkdirSync(artifactsDir, { recursive: true });
        }
        const filePath = path.join(artifactsDir, fileName);
        fs.writeFileSync(filePath, fileContent, "utf8");
      } catch (err) {
        log(`Failed to save file: ${err}`);
      }
      break;
    default:
      break;
  }
}

function log(message: string) {
  detoxLog.info(`[E2E Bridge Server]: ${message}`);
}

async function acceptTerms() {
  postMessage({ type: "acceptTerms", id: uniqueId() });
}

function postMessage(message: MessageData) {
  log(`Message sending ${message.type}: ${message.id}`);
  try {
    webSocket.messages[message.id] = message;
    if (webSocket.ws) {
      webSocket.ws.send(JSON.stringify(message));
    } else {
      log("WebSocket connection is not open. Message not sent.");
    }
  } catch (error: unknown) {
    detoxLog.error(
      `Error occurred while waiting for WebSocket connection: ${JSON.stringify(error)}`,
    );
  }
}
