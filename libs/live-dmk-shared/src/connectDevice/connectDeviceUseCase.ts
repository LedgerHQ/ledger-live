import type { ConnectedDevice, DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { log } from "@ledgerhq/logs";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { Observable, of } from "rxjs";
import { catchError } from "rxjs/operators";

import { DefaultConnectDeviceStateMachine } from "./ConnectDeviceStateMachine";
import {
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
  type ConnectDeviceMapConnectionError,
  type ConnectDeviceMatchDiscoveredDevices,
  type KnownDevice,
} from "./types";
import { filterKnownDevicesByAcceptedModels, findReusableSession } from "./utils";
import {
  type BaseConnectionError,
  type BaseDiscoveryError,
  type DeviceConnectionResult,
  type DeviceDiscoveryService,
  type UnknownDiscoveryError,
} from "../deviceConnectivity/types";
import type { MultiSession } from "../deviceConnectivity/connectSession";

const LOG_TYPE = "connectDeviceUseCase";

export type ConnectDeviceUseCaseInput<
  TDiscoveryError extends BaseDiscoveryError = BaseDiscoveryError,
  TConnectionError extends BaseConnectionError = BaseConnectionError,
> = {
  knownDevices: Array<KnownDevice>;
  acceptedDeviceModelIds?: Array<DeviceModelId>;
  dmk: DeviceManagementKit;
  deviceDiscoveryService: DeviceDiscoveryService<TDiscoveryError>;
  matchDiscoveredDevices: ConnectDeviceMatchDiscoveredDevices;
  mapConnectionError: ConnectDeviceMapConnectionError<TConnectionError>;
  onConnected: (result: DeviceConnectionResult) => void;
  buildCompatDeviceId?: (device: DeviceConnectionResult["connectedDevice"]) => string;
  /**
   * Decides whether a connected session can be taken as the connection without discovery. Defaults
   * to reusing it. A session the host does not accept is left to discovery, so a device that is not
   * the expected one never ends the connection. The flow reuses a session only when exactly one
   * session of an accepted model passes.
   */
  canReuseConnectedSession?: (session: ConnectedDevice) => boolean;
  /** Omit it to keep one DMK session at a time, with the session refresher off. */
  multiSession?: MultiSession;
};

export function connectDeviceUseCase<
  TDiscoveryError extends BaseDiscoveryError = BaseDiscoveryError,
  TConnectionError extends BaseConnectionError = BaseConnectionError,
>(
  input: ConnectDeviceUseCaseInput<TDiscoveryError, TConnectionError>,
): Observable<ConnectDeviceUIState<TDiscoveryError | UnknownDiscoveryError, TConnectionError>> {
  return new Observable<
    ConnectDeviceUIState<TDiscoveryError | UnknownDiscoveryError, TConnectionError>
  >(observer => {
    const reusableSession = findReusableSession(
      input.dmk.listConnectedDevices(),
      input.acceptedDeviceModelIds,
      input.canReuseConnectedSession,
    );
    const knownDevices = filterKnownDevicesByAcceptedModels(
      input.knownDevices,
      input.acceptedDeviceModelIds,
    );

    const stateMachine = new DefaultConnectDeviceStateMachine<TDiscoveryError, TConnectionError>({
      ...input,
      knownDevices,
      sessionId: reusableSession?.sessionId ?? null,
      observer,
    });

    stateMachine.start();

    return () => {
      stateMachine.stop();
    };
  }).pipe(
    /**
     * These errors are not expected to happen in practice: handled connection failures are emitted as
     * ConnectionError UI states by the inner SM, and listConnectedDevices should never throw.
     * This is purely defensive programming: we don't want the outer observable to error.
     */
    catchError(error => {
      log(LOG_TYPE, "unexpected error escaped the connect device state machine", { error });
      return of<ConnectDeviceUIState<TDiscoveryError | UnknownDiscoveryError, TConnectionError>>({
        type: ConnectDeviceUIStateTypes.UnknownError,
        error,
      });
    }),
  );
}
