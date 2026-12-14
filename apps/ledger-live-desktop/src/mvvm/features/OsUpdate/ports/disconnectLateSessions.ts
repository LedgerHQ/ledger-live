import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";

export function disconnectLateSessions(appDmk: DeviceManagementKit) {
  let hasRecoveryEnded = false;

  const connect: DeviceManagementKit["connect"] = async args => {
    const sessionId = await appDmk.connect(args);
    if (hasRecoveryEnded) await appDmk.disconnect({ sessionId });
    return sessionId;
  };

  return {
    dmk: Object.assign(Object.create(appDmk), { connect }) as DeviceManagementKit,
    setRecoveryEnded: (ended: boolean) => {
      hasRecoveryEnded = ended;
    },
  };
}
