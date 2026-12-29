import {
  BatteryStatusType,
  type ConnectedDevice,
  type DeviceManagementKit,
  DeviceModelId,
  DeviceStatus,
  GetBatteryStatusCommand,
  isSuccessCommandResult,
} from "@ledgerhq/device-management-kit";
import {
  catchError,
  defer,
  distinctUntilChanged,
  EMPTY,
  exhaustMap,
  filter,
  from,
  map,
  merge,
  type Observable,
  shareReplay,
  switchMap,
  timer,
  withLatestFrom,
} from "rxjs";
import type { SessionStatus } from "./activeDeviceState";

const MODELS_WITH_BATTERY = new Set<DeviceModelId>([
  DeviceModelId.NANO_X,
  DeviceModelId.STAX,
  DeviceModelId.FLEX,
  DeviceModelId.APEX,
]);

export type SessionStatusDmk = Pick<DeviceManagementKit, "getDeviceSessionState" | "sendCommand">;

export type WatchSessionStatusOptions = Readonly<{
  /** Omit it to never read the battery. */
  batteryPollingInterval?: number;
  /** `false` while a legacy job holds the session: a command between two of its APDUs breaks it. */
  canSendCommand: (sessionId: string) => boolean;
  /** Stops the battery reads, for example while the app is in the background. */
  isPaused$: Observable<boolean>;
}>;

/**
 * The lock state comes from the DMK session state, kept fresh by the session refresher. The battery
 * is read apart, slowly, on the models that report it, and only while the device is idle and
 * unlocked.
 */
export function watchSessionStatus(
  dmk: SessionStatusDmk,
  device: ConnectedDevice,
  { batteryPollingInterval, canSendCommand, isPaused$ }: WatchSessionStatusOptions,
): Observable<Partial<SessionStatus>> {
  const { sessionId } = device;
  const sessionState$ = defer(() => dmk.getDeviceSessionState({ sessionId })).pipe(
    catchError(() => EMPTY),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
  const lock$ = sessionState$.pipe(
    map(({ deviceStatus }) => deviceStatus === DeviceStatus.LOCKED),
    distinctUntilChanged(),
    map(isLocked => ({ isLocked })),
  );
  if (batteryPollingInterval === undefined || !MODELS_WITH_BATTERY.has(device.modelId)) {
    return lock$;
  }

  const battery$ = isPaused$.pipe(
    switchMap(isPaused => (isPaused ? EMPTY : timer(0, batteryPollingInterval))),
    withLatestFrom(sessionState$),
    filter(
      ([, { deviceStatus }]) =>
        deviceStatus === DeviceStatus.CONNECTED && canSendCommand(sessionId),
    ),
    exhaustMap(() =>
      from(
        dmk.sendCommand({
          sessionId,
          command: new GetBatteryStatusCommand({
            statusType: BatteryStatusType.BATTERY_PERCENTAGE,
          }),
        }),
      ).pipe(catchError(() => EMPTY)),
    ),
    filter(isSuccessCommandResult),
    map(({ data }) => data),
    filter((data): data is number => typeof data === "number"),
    map(batteryPercent => ({ batteryPercent })),
  );
  return merge(lock$, battery$);
}
