import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";

export async function disconnectDmkSessions(dmk: DeviceManagementKit): Promise<void> {
  await Promise.allSettled(
    dmk
      .listConnectedDevices()
      .filter(({ type }) => type === "USB")
      .map(({ sessionId }) => dmk.disconnect({ sessionId })),
  );
}
