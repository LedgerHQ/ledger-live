import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { firstValueFrom, fromEvent, takeUntil } from "rxjs";

export async function ensureDmkSession(
  dmk: DeviceManagementKit,
  signal: AbortSignal,
): Promise<void> {
  const hasSession = dmk.listConnectedDevices().some(({ type }) => type === "USB");
  if (hasSession) return;

  const [discoveredDevice] = await firstValueFrom(
    dmk.listenToAvailableDevices({}).pipe(takeUntil(fromEvent(signal, "abort"))),
    { defaultValue: [] },
  );
  signal.throwIfAborted();
  await dmk.connect({
    device: discoveredDevice,
    sessionRefresherOptions: { isRefresherDisabled: true },
  });
}
