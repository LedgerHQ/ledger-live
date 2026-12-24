import { splitSavedSettings } from "LLM/features/Settings/persistence/savedSettingsSections";
import { Platform } from "react-native";
import invariant from "invariant";
import { Subject } from "rxjs";
import { store } from "~/state-manager/configureStore";
import { importSettings, setLastConnectedDevice, setMockServerSettings } from "~/actions/settings";
import {
  setOverride,
  setAllOverrides,
  selectFeature,
  getAllFeatureFlags,
  selectRemoteFlagsReady,
} from "@shared/feature-flags";
import { subscribeToRemoteFlags } from "~/firebase/remoteConfig";
import { importStore as importAccountsRaw } from "~/actions/accounts";
import { importPersistedKeyRingState } from "@features/platform-key-ring";
import { setContacts } from "@domain/entity-contact";
import { identitiesSlice } from "@domain/entity-client-identity";
import { importPostOnboardingState } from "@ledgerhq/live-common/postOnboarding/actions";
import { restorePayCardBalanceFilter } from "@features/flow-pay-balance/state";
import { restorePayCardFeatureTour } from "@features/flow-pay-feature-tour/state";
import { restoreReceiveVerifyHint } from "@features/flow-receive/state";
import { restorePayCardLoginIntro } from "@features/flow-pay-card-auth/state";
import { restorePayCardOnboardingWidget } from "@features/flow-pay-card-widget/state";
import { exportSelector as accountsExportSelector } from "~/reducers/accounts";
import { saveAccounts } from "~/db";
import { acceptGeneralTerms } from "~/logic/terms";
import { navigate } from "~/rootnavigation";
import { addKnownBleDevice, removeKnownBleDevice, removeKnownBleDevices } from "~/actions/ble";
import { LaunchArguments } from "react-native-launch-arguments";
import logReport from "~/log-report";
import { webviewLogStore } from "~/e2e/webviewLogStore";
import { ptxHandoffStore } from "~/e2e/ptxHandoffStore";
import { MessageData, ServerData, mockDeviceEventSubject } from "./types";
import type { RemoteFlagsStatus } from "@ledgerhq/live-e2e-shared/bridge/types";
import { getAllEnvs, setEnv } from "@shared/env";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import Config from "react-native-config";
import type { FeatureId, Feature, PartialFeatures } from "@shared/feature-flags";
import { bleDevicesSelector } from "~/reducers/ble";
import { addKnownDevice, knownDevicesSelector, removeKnownDevices } from "~/reducers/knownDevices";
import { mockServerSettingsSelector } from "~/reducers/settings";
import {
  buildSpeculosLegacyDeviceId,
  getDeviceManagementKit,
  isSpeculosLegacyDeviceId,
  mockserverIdentifier,
  speculosIdentifier,
  speculosTargetSubject,
} from "@ledgerhq/live-dmk-mobile";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { appNetworkLogStore, initAppNetworkLogging } from "../appNetworkLogStore";
import { readLaunchForceProvider } from "~/launchForceProvider";

export const e2eBridgeClient = new Subject<MessageData>();

let ws: WebSocket;
let retryCount = 0;
const maxRetries = 5; // Maximum number of retry attempts
const retryDelay = 500; // Initial retry delay in milliseconds

async function disconnectAllSpeculosSessions() {
  const dmk = getDeviceManagementKit();
  await Promise.all(
    dmk
      .listConnectedDevices()
      .filter(device => device.transport === speculosIdentifier)
      .map(({ sessionId }) => dmk.disconnect({ sessionId }).catch(() => {})),
  );
}

function removeKnownSpeculosDevices() {
  const deviceIds = knownDevicesSelector(store.getState())
    .filter(device => device.transport === speculosIdentifier)
    .map(device => device.id);

  if (deviceIds.length) {
    store.dispatch(removeKnownDevices(deviceIds));
  }
}

function overrideLedgerSyncEnvironment() {
  const environment = LaunchArguments.value()["ledger_sync_environment"];
  if (environment !== "PROD" && environment !== "STAGING") return;

  log(`[E2E Bridge Client]: Ledger Sync environment=${environment}`);
  store.dispatch(
    setOverride({
      key: "llmWalletSync",
      value: {
        enabled: false,
        params: { environment, watchConfig: {}, learnMoreLink: "" },
      },
    }),
  );
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value !== "";

function applyMockServerLaunchArgs() {
  const args = LaunchArguments.value();
  const url = args["mockServerUrl"];
  const token = args["mockServerToken"];
  const model = args["mockServerModel"];
  if (!isNonEmptyString(url) || !isNonEmptyString(token) || !isNonEmptyString(model)) return;

  const provider = readLaunchForceProvider(args["forceProvider"]);
  if (provider !== undefined) {
    setEnv("FORCE_PROVIDER", provider);
  }
  const previousSettings = mockServerSettingsSelector(store.getState());
  const isNewSession = previousSettings.url !== url || previousSettings.token !== token;
  if (isNewSession) {
    const mockDeviceIds = knownDevicesSelector(store.getState())
      .filter(device => device.transport === mockserverIdentifier)
      .map(device => device.id);
    store.dispatch(removeKnownDevices(mockDeviceIds));
  }
  store.dispatch(setMockServerSettings({ enabled: true, url, token }));

  seedMockServerKnownDevice(model as DeviceModelId);
}

function seedMockServerKnownDevice(model: DeviceModelId) {
  const alreadySeeded = knownDevicesSelector(store.getState()).some(
    device => device.transport === mockserverIdentifier && device.deviceModelId === model,
  );
  if (alreadySeeded) return;

  store.dispatch(
    addKnownDevice({
      transport: mockserverIdentifier,
      id: "",
      name: null,
      deviceModelId: model,
    }),
  );
}

export function init() {
  applyMockServerLaunchArgs();
  const wsPort = LaunchArguments.value()["wsPort"] || "8099";
  const wsToken = LaunchArguments.value()["wsToken"];
  const mock = LaunchArguments.value()["mock"];
  const disable_broadcast = LaunchArguments.value()["disable_broadcast"];

  log(`[E2E Bridge Client]: wsPort=${wsPort}, mock=${mock}`);

  if (mock == "0") {
    setEnv("MOCK", "");
    setEnv("MOCK_COUNTERVALUES", "");
    Config.MOCK = "";
  }
  setEnv("DISABLE_TRANSACTION_BROADCAST", disable_broadcast != "0");
  overrideLedgerSyncEnvironment();

  initAppNetworkLogging();

  if (ws) {
    ws.close();
  }

  const ipAddress = Platform.OS === "ios" ? "localhost" : "10.0.2.2";
  const path = `${ipAddress}:${wsPort}`;
  ws = new WebSocket(`ws://${path}/?token=${wsToken}`);

  ws.onopen = () => {
    log(`Connection opened on ${path}`);
    retryCount = 0; // Reset retry count on successful connection
  };

  ws.onerror = error => {
    log(`WebSocket error: ${JSON.stringify(error)}`);
    if (retryCount < maxRetries) {
      retryCount++;
      const retryTimeout = retryDelay * Math.pow(2, retryCount);
      log(`Retrying connection in ${retryTimeout}ms (attempt ${retryCount} of ${maxRetries})`);
      setTimeout(init, retryTimeout);
    } else {
      log(`Max retries (${maxRetries}) reached. Cannot establish WebSocket connection.`);
    }
  };

  ws.onmessage = onMessage;
}

const REMOTE_FLAGS_WAIT_CAP_MS = 10_000;

function whenRemoteFlagsReady(capMs: number): Promise<void> {
  if (selectRemoteFlagsReady(store.getState())) return Promise.resolve();
  return new Promise(resolve => {
    const settle = () => {
      clearTimeout(timer);
      unsubscribe();
      resolve();
    };
    const timer = setTimeout(settle, capMs);
    const unsubscribe = store.subscribe(() => {
      if (selectRemoteFlagsReady(store.getState())) settle();
    });
  });
}

/** `subscribeToRemoteFlags` calls back at once when a fetch has already succeeded. */
function hasFetchedRemoteFlags(): boolean {
  let fetched = false;
  subscribeToRemoteFlags(() => {
    fetched = true;
  })();
  return fetched;
}

function remoteFlagsStatus(): RemoteFlagsStatus {
  if (!selectRemoteFlagsReady(store.getState())) return "pending";
  return hasFetchedRemoteFlags() ? "fetched" : "failed";
}

async function onMessage(event: WebSocketMessageEvent) {
  try {
    invariant(typeof event.data === "string", "[E2E Bridge Client]: Message data must be string");
    const msg: MessageData = JSON.parse(event.data);
    invariant(msg.type, "[E2E Bridge Client]: type is missing");

    // addKnownSpeculos carries the Speculinho session token.
    const loggedMsg = msg.type === "addKnownSpeculos" ? { ...msg, payload: "[redacted]" } : msg;
    log(`Message recieved\n${JSON.stringify(loggedMsg, null, 2)}`);

    e2eBridgeClient.next(msg);

    switch (msg.type) {
      case "setGlobals":
        Object.entries(msg.payload).forEach(([k, v]) => {
          //  @ts-expect-error global bullshit
          global[k] = v;
        });
        break;
      case "acceptTerms":
        acceptGeneralTerms(store);
        break;
      case "importAccounts": {
        (await importAccountsRaw({ active: msg.payload }))(store.dispatch);
        try {
          // workaround: persist bridge-imported accounts so they survive app restarts (QAA-1353)
          await saveAccounts(await accountsExportSelector(store.getState()));
        } catch (error) {
          log(`Failed to persist bridge-imported accounts: ${String(error)}`);
        }
        break;
      }
      case "importTrustchain": {
        // Boot hydration has already run and minted throwaway member credentials, so this
        // overwrites them. DBSave persists the slice on its own.
        store.dispatch(importPersistedKeyRingState(msg.payload));
        break;
      }
      case "importContacts": {
        store.dispatch(setContacts(msg.payload));
        postMessage({ type: "contactsImported", id: msg.id, payload: "" });
        break;
      }
      case "mockDeviceEvent": {
        msg.payload.forEach(e => mockDeviceEventSubject.next(e));
        break;
      }
      case "importSettings": {
        const { legacy, sectionActions } = splitSavedSettings(msg.payload);
        store.dispatch(importSettings(legacy));
        sectionActions.forEach(action => store.dispatch(action));
        break;
      }
      case "importPostOnboarding": {
        store.dispatch(importPostOnboardingState({ newState: msg.payload }));
        break;
      }
      case "importPayCard": {
        // The same fan-out LedgerStore performs on the persisted blob: one payload, one slice each.
        store.dispatch(restorePayCardFeatureTour(msg.payload));
        store.dispatch(restorePayCardBalanceFilter(msg.payload));
        store.dispatch(restorePayCardLoginIntro(msg.payload));
        store.dispatch(restorePayCardOnboardingWidget(msg.payload));
        break;
      }
      case "importReceiveVerifyHint": {
        store.dispatch(restoreReceiveVerifyHint(msg.payload));
        break;
      }
      case "overrideFeatureFlags": {
        store.dispatch(setAllOverrides(msg.payload as PartialFeatures));
        break;
      }
      case "overrideFeatureFlag": {
        const { id, value } = msg.payload as { id: FeatureId; value: Feature | undefined };
        store.dispatch(setOverride({ key: id, value }));
        break;
      }
      case "overrideUserId": {
        store.dispatch(identitiesSlice.actions.importFromLegacy({ userId: msg.payload }));
        break;
      }
      case "overrideLiveConfig": {
        LiveConfig.setAllOverrides(msg.payload);
        break;
      }
      case "navigate":
        navigate(msg.payload, {});
        break;
      case "getLogs": {
        const payload = JSON.stringify({
          appLogs: logReport.getLogs(),
          appNetworkLogs: appNetworkLogStore.getNetworkLogs(),
          appNetworkSummary: appNetworkLogStore.getSummary(),
          webviewNetworkLogs: webviewLogStore.getNetworkLogs(),
          webviewConsoleLogs: webviewLogStore.getConsoleLogs(),
          webviewLoadErrors: webviewLogStore.getLoadErrors(),
        });
        postMessage({
          type: "appLogs",
          id: msg.id,
          payload,
        });
        break;
      }
      case "getPtxHandoff": {
        postMessage({
          type: "ptxHandoff",
          id: msg.id,
          payload: ptxHandoffStore.take() ?? "",
        });
        break;
      }
      case "getFlags": {
        const payload = JSON.stringify(
          getAllFeatureFlags(key => selectFeature(store.getState(), key) ?? null),
        );
        postMessage({
          type: "appFlags",
          id: msg.id,
          payload,
        });
        break;
      }
      case "waitRemoteFlags": {
        await whenRemoteFlagsReady(REMOTE_FLAGS_WAIT_CAP_MS);
        postMessage({ type: "remoteFlagsStatus", id: msg.id, payload: remoteFlagsStatus() });
        break;
      }
      case "getEnvs": {
        const payload = JSON.stringify(getAllEnvs());
        postMessage({
          type: "appEnvs",
          id: msg.id,
          payload,
        });
        break;
      }
      case "addKnownSpeculos": {
        const {
          address,
          model,
          sessionToken,
        }: { address: string; model: DeviceModelId; sessionToken?: string } = JSON.parse(
          msg.payload,
        );
        await disconnectAllSpeculosSessions();
        const speculosDeviceId = buildSpeculosLegacyDeviceId(address);
        const knownSpeculosIds = bleDevicesSelector(store.getState())
          .map(device => device.id)
          .filter(isSpeculosLegacyDeviceId);
        if (knownSpeculosIds.length) {
          store.dispatch(removeKnownBleDevices(knownSpeculosIds));
        }
        store.dispatch(
          setLastConnectedDevice({
            deviceId: speculosDeviceId,
            deviceName: address,
            wired: false,
            modelId: model,
          }),
        );
        store.dispatch(
          addKnownBleDevice({
            id: speculosDeviceId,
            name: address,
            modelId: model,
          }),
        );
        // Device intents and `withDevice` both reach Speculos through this app DMK target.
        speculosTargetSubject.next({
          url: address,
          deviceModelId: ledgerToDmkDeviceIdMap[model],
          bearerToken: sessionToken,
        });
        removeKnownSpeculosDevices();
        store.dispatch(
          addKnownDevice({
            transport: speculosIdentifier,
            id: speculosDeviceId,
            name: address,
            deviceModelId: model,
          }),
        );
        setEnv("DEVICE_PROXY_URL", address);
        break;
      }
      case "removeKnownSpeculos": {
        const address = msg.payload;
        await disconnectAllSpeculosSessions();
        store.dispatch(removeKnownBleDevice(buildSpeculosLegacyDeviceId(address)));
        speculosTargetSubject.next(null);
        removeKnownSpeculosDevices();
        setEnv("DEVICE_PROXY_URL", "");
        break;
      }
      case "swapSetup":
        setEnv("SWAP_DISABLE_APPS_INSTALL", true);
        setEnv(
          "SWAP_API_BASE",
          msg.swapApiBase ?? "https://global.api.stg.ledger-test.com/swap/v5",
        );
        postMessage({ type: "swapSetupDone", id: msg.id });
        break;
      default:
        break;
    }
    postMessage({ type: "ACK", id: msg.id });
  } catch (error) {
    log(`Error processing message: ${error}`);
  }
}

export function sendWalletAPIResponse(payload: Record<string, unknown>) {
  postMessage({
    type: "walletAPIResponse",
    payload,
  });
}

export function sendFile(payload: { fileName: string; fileContent: string }) {
  postMessage({
    type: "appFile",
    payload: JSON.stringify(payload),
  });
}

export function sendLocalManifestsImported(id: string, manifestIds: string[]) {
  postMessage({
    type: "localManifestsImported",
    id,
    payload: JSON.stringify(manifestIds),
  });
}

export function sendSwapLiveAppReady() {
  postMessage({
    type: "swapLiveAppReady",
  });
}

export function sendEarnLiveAppReady() {
  postMessage({
    type: "earnLiveAppReady",
  });
}

const redactSecureChannelToken = (value: string): string =>
  value
    .replace(/(\/secure-channel\/)[^/?#"\\]+/g, "$1***")
    .replace(/([?&]token=)[^&#"]+/g, "$1***");

async function postMessage(message: ServerData) {
  log(`Message sending\n${redactSecureChannelToken(JSON.stringify(message, null, 2))}`);
  try {
    if (ws) {
      ws.send(JSON.stringify(message));
    } else {
      log("WebSocket connection is not open. Message not sent.");
    }
  } catch (error: unknown) {
    log(`Error occurred while waiting for WebSocket connection: ${JSON.stringify(error)}`);
  }
}

function log(message: string) {
  // eslint-disable-next-line no-console
  console.log(`[E2E Bridge Client]: ${message}`);
}
