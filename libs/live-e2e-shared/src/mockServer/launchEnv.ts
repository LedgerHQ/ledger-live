import type { MockDevice } from "./devices";

/** Fills in the latest firmware for any device that does not pin one. */
export async function withResolvedFirmware(device: MockDevice): Promise<MockDevice> {
  if (device.firmware_version) return device;
  return { ...device, firmware_version: process.env.SPECULOS_FIRMWARE_VERSION };
}

/** The launch env that points an app's DMK at the mock server with this session seeded. */
export async function mockServerEnv(session: {
  devices: MockDevice[];
  seed?: string;
}): Promise<Record<string, string>> {
  const { seed, ...sessionImport } = session;
  const devices = await Promise.all(sessionImport.devices.map(withResolvedFirmware));
  const trimmedSeed = seed?.trim();

  return {
    MOCK_SERVER_TRANSPORT: "1",
    MOCK_SERVER_SESSION: JSON.stringify({ ...sessionImport, devices }),
    ...(trimmedSeed ? { MOCK_SERVER_SEED: trimmedSeed } : {}),
    ...(process.env.MOCK_SERVER_TRANSPORT_URL
      ? { MOCK_SERVER_TRANSPORT_URL: process.env.MOCK_SERVER_TRANSPORT_URL }
      : {}),
  };
}
