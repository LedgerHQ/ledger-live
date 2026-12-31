import { expect } from "@playwright/test";
import { deviceUnderTest, type MockDevice } from "@ledgerhq/live-e2e-shared/mockServer/devices";
import { withInstallHashes } from "@ledgerhq/live-e2e-shared/mockServer/installedApps";
import { mockServerEnv } from "@ledgerhq/live-e2e-shared/mockServer/launchEnv";
import {
  assertMockServerReachable,
  mockServerBaseUrl,
} from "@ledgerhq/live-e2e-shared/mockServer/session";
import { MockServerDevicePage } from "tests/page/mockServerDevice.page";
import base from "tests/fixtures/common";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import {
  getLatestFirmwareVersion,
  getPreviousFirmwareVersion,
} from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { getUserdataUserId } from "tests/utils/userdata";

const SESSION_TOKEN_TIMEOUT_MS = TIMEOUT.xlarge;

type MockServerFixtures = {
  mockDevice: MockDevice;
  mockDeviceParams: Partial<MockDevice>;
  /** Boots the device on the newest OS the Manager API still offers an update from. */
  osUpdateAvailable: boolean;
  /** Boots the device on the newest OS, so the checks offer no update whatever the Speculos catalog. */
  osUpToDate: boolean;
  /** Manager catalog provider used to resolve install hashes and `FORCE_PROVIDER`. */
  catalogProvider: number;
  /** Mnemonic passed to the mock server session as `MOCK_SERVER_SEED`. */
  mockDeviceSeed: string | undefined;
  mockServer: MockServerDevicePage;
};

/**
 * Drives onboarding against an emulated device served by the Device Management Kit
 * mock server (see `renderer/mockServerTransport.ts`) rather than Speculos: the app
 * provisions a session at boot and the transport discovers the seeded device.
 */
export const test = base.extend<MockServerFixtures>({
  mockDeviceParams: [{}, { option: true }],
  osUpdateAvailable: [false, { option: true }],
  osUpToDate: [false, { option: true }],
  catalogProvider: [1, { option: true }],
  mockDeviceSeed: [undefined, { option: true }],

  mockDevice: async ({ mockDeviceParams, osUpdateAvailable, osUpToDate, userdataFile }, use) => {
    const device = { ...deviceUnderTest(), ...mockDeviceParams };
    if (osUpToDate && osUpdateAvailable) {
      throw new Error("osUpToDate and osUpdateAvailable are exclusive: set one firmware state");
    }
    if (osUpToDate) {
      device.firmware_version = await getLatestFirmwareVersion(device.modelId);
    }
    if (osUpdateAvailable) {
      const userId = await getUserdataUserId(userdataFile);
      device.firmware_version = await getPreviousFirmwareVersion(device.modelId, userId);
    }
    await use(device);
  },

  // Attaches to the session the app created. Retrying as the token is published after launch.
  mockServer: async ({ page }, use) => {
    let token = "";
    await expect(async () => {
      token = (await page.evaluate(() => window.ledger?.getMockServerSessionToken?.())) ?? "";
      expect(token, "the app published no mock server session token").not.toBe("");
    }).toPass({ timeout: SESSION_TOKEN_TIMEOUT_MS });

    await use(new MockServerDevicePage({ baseUrl: mockServerBaseUrl(), token }));
  },

  env: async ({ mockDevice, catalogProvider, mockDeviceSeed }, use) => {
    await assertMockServerReachable();

    // `apps` entries that do not pin a hash get one looked up for the device under test,
    // so a seeded session still follows SPECULOS_DEVICE.
    const devices = [
      mockDevice.apps?.length
        ? {
            ...mockDevice,
            apps: await withInstallHashes(
              mockDevice.modelId,
              mockDevice.apps,
              catalogProvider === 1
                ? undefined
                : { firmware: mockDevice.firmware_version, provider: catalogProvider },
            ),
          }
        : mockDevice,
    ];

    const launchEnv = await mockServerEnv({ devices, seed: mockDeviceSeed });
    if (catalogProvider !== 1) {
      launchEnv.FORCE_PROVIDER = String(catalogProvider);
    }
    // Setup-only Speculos is already stopped. Leaving its port set makes discovery
    // probe that emulator while the test is talking to the mock server.
    launchEnv.SPECULOS_API_PORT = "";
    launchEnv.SPECULOS_ADDRESS = "";
    await use(launchEnv);
  },
});

export default test;
