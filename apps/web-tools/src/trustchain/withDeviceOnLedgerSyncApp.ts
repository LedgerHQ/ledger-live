import connectApp, { type ConnectAppEvent } from "@ledgerhq/live-common/hw/connectApp";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { TRUSTCHAIN_APP_NAME } from "@ledgerhq/hw-ledger-key-ring-protocol";
import type { WithDevice } from "@ledgerhq/ledger-key-ring-protocol/types";
import { EMPTY, mergeMap, of, take, throwError, throwIfEmpty, type Observable } from "rxjs";

function namedError(name: string, message: string): Error {
  return Object.assign(new Error(message), { name });
}

function openedOrError(event: ConnectAppEvent): Observable<ConnectAppEvent> {
  switch (event.type) {
    case "opened":
      return of(event);
    case "lockedDevice":
      return throwError(() =>
        namedError(
          "LockedDeviceError",
          `The device is locked: unlock it to open ${TRUSTCHAIN_APP_NAME}`,
        ),
      );
    case "app-not-installed":
      return throwError(() =>
        namedError("AppNotInstalled", `${TRUSTCHAIN_APP_NAME} is not installed on the device`),
      );
    case "disconnected":
      return event.expected
        ? EMPTY
        : throwError(() =>
            namedError(
              "DisconnectedDevice",
              `The device disconnected while opening ${TRUSTCHAIN_APP_NAME}`,
            ),
          );
    default:
      return EMPTY;
  }
}

export const withDeviceOnLedgerSyncApp: WithDevice = (deviceId, options) => job =>
  connectApp()({
    deviceId,
    deviceName: null,
    request: { appName: TRUSTCHAIN_APP_NAME, allowPartialDependencies: false },
  }).pipe(
    mergeMap(openedOrError),
    take(1),
    throwIfEmpty(() =>
      namedError("AppNotOpened", `${TRUSTCHAIN_APP_NAME} was not opened on the device`),
    ),
    mergeMap(() => withDevice(deviceId, options)(job)),
  );
