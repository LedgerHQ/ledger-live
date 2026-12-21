import "../live-common-setup-network";
import { registerTransportModule } from "@ledgerhq/live-common/hw/index";
import {
  DeviceManagementKitBuilder,
  DeviceStatus,
  type TransportIdentifier,
} from "@ledgerhq/device-management-kit";
import { webBleIdentifier, webBleTransportFactory } from "@ledgerhq/device-transport-kit-web-ble";
import { webHidIdentifier, webHidTransportFactory } from "@ledgerhq/device-transport-kit-web-hid";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { listen } from "@ledgerhq/logs";
import { firstValueFrom, type Subscription } from "rxjs";
import { DEFAULT_WEB_TRANSPORT_DEVICE_ID } from "./webTransports";

listen(log => {
  console.log(log.type + ": " + log.message);
});

const dmk = new DeviceManagementKitBuilder()
  .addTransport(webHidTransportFactory)
  .addTransport(webBleTransportFactory)
  .build();

const transportIdentifiers: Record<string, TransportIdentifier> = {
  webhid: webHidIdentifier,
  webble: webBleIdentifier,
};

function getTransportIdentifier(deviceId: string): TransportIdentifier {
  return transportIdentifiers[deviceId] ?? transportIdentifiers[DEFAULT_WEB_TRANSPORT_DEVICE_ID];
}

type SessionCache = {
  sessionId: string;
  transportIdentifier: TransportIdentifier;
  transport: DmkCompatTransport;
  subscription: Subscription;
};
type OpeningPromise = {
  transportIdentifier: TransportIdentifier;
  promise: Promise<DmkCompatTransport>;
};
let sessionCache: SessionCache | null = null;
let opening: OpeningPromise | null = null;

function clearCache() {
  sessionCache?.subscription.unsubscribe();
  sessionCache = null;
}

function evictSession(sessionId: string) {
  clearCache();
  return dmk.disconnect({ sessionId }).catch(() => {});
}

async function doOpen(transportIdentifier: TransportIdentifier): Promise<DmkCompatTransport> {
  if (sessionCache) {
    const state =
      sessionCache.transportIdentifier === transportIdentifier
        ? await firstValueFrom(
            dmk.getDeviceSessionState({ sessionId: sessionCache.sessionId }),
          ).catch(() => null)
        : null;

    if (state && state.deviceStatus !== DeviceStatus.NOT_CONNECTED) {
      return sessionCache.transport;
    }
    await evictSession(sessionCache.sessionId);
  }

  const device = await firstValueFrom(
    dmk.startDiscovering({ transport: transportIdentifier }),
  ).finally(() => dmk.stopDiscovering().catch(() => {}));
  const sessionId = await dmk.connect({
    device,
    sessionRefresherOptions: { isRefresherDisabled: true },
  });
  const transport = new DmkCompatTransport(dmk, sessionId);

  const subscription = dmk.getDeviceSessionState({ sessionId }).subscribe({
    next: state => {
      if (
        state.deviceStatus === DeviceStatus.NOT_CONNECTED &&
        sessionCache?.sessionId === sessionId
      ) {
        clearCache();
      }
    },
    error: () => {
      if (sessionCache?.sessionId === sessionId) clearCache();
    },
    complete: () => {
      if (sessionCache?.sessionId === sessionId) clearCache();
    },
  });

  sessionCache = { sessionId, transportIdentifier, transport, subscription };

  return transport;
}

function open(deviceId: string): Promise<DmkCompatTransport> {
  const transportIdentifier = getTransportIdentifier(deviceId);
  if (opening?.transportIdentifier === transportIdentifier) return opening.promise;

  const pending = opening?.promise.catch(() => {}) ?? Promise.resolve();
  const promise = pending.then(() => doOpen(transportIdentifier));
  const current = { transportIdentifier, promise };
  opening = current;
  void promise
    .catch(() => {})
    .finally(() => {
      if (opening === current) opening = null;
    });
  return promise;
}

registerTransportModule({
  id: "dmk",
  open,
  disconnect: () => {
    if (!sessionCache) return Promise.resolve();
    const { sessionId } = sessionCache;
    clearCache();
    return dmk.disconnect({ sessionId }).catch(() => {});
  },
});
