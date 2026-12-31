import {
  GetOsVersionCommand,
  isSuccessCommandResult,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import { CantOpenDevice } from "@ledgerhq/hw-transport/errors";
import {
  DeviceExtractOnboardingStateError,
  UnexpectedBootloader,
} from "@ledgerhq/live-common/errors";
import { extractOnboardingState } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { filter, firstValueFrom, fromEvent, map, takeUntil, timer } from "rxjs";

async function findRestoreDevice(dmk: DeviceManagementKit, deviceId: string, signal: AbortSignal) {
  const device = await firstValueFrom(
    dmk.listenToAvailableDevices({}).pipe(
      map(devices => devices.find(candidate => candidate.id === deviceId)),
      filter(candidate => candidate !== undefined),
      takeUntil(fromEvent(signal, "abort")),
      takeUntil(timer(10000)),
    ),
    { defaultValue: null },
  );
  signal.throwIfAborted();
  if (!device) throw new CantOpenDevice();
  return device;
}

export async function readRestoreDevice(deviceId: string, signal: AbortSignal): Promise<boolean> {
  const dmk = getDeviceManagementKit();
  const findSession = () => dmk.listConnectedDevices().find(device => device.id === deviceId);
  let existing = findSession();
  let sessionId = existing?.sessionId;
  if (!sessionId) {
    const device = await findRestoreDevice(dmk, deviceId, signal);
    existing = findSession();
    sessionId =
      existing?.sessionId ??
      (await dmk.connect({ device, sessionRefresherOptions: { isRefresherDisabled: true } }));
  }

  try {
    signal.throwIfAborted();
    if (dmk.getConnectedDevice({ sessionId }).id !== deviceId) throw new CantOpenDevice();
    const result = await dmk.sendCommand({ sessionId, command: new GetOsVersionCommand() });
    if (isSuccessCommandResult(result)) {
      const { isBootloader, isOsu, seFlags } = result.data;
      if (isBootloader) throw new UnexpectedBootloader();
      if (isOsu) throw new DeviceExtractOnboardingStateError("Device is updating its OS");
      return extractOnboardingState(Buffer.from(seFlags)).isOnboarded;
    }
    const cause = result.error.originalError;
    if (
      cause &&
      typeof cause === "object" &&
      "errorCode" in cause &&
      (cause.errorCode === "6d06" || cause.errorCode === "6d07")
    )
      return false;
    throw result.error;
  } finally {
    if (!existing) await dmk.disconnect({ sessionId }).catch(() => undefined);
  }
}
