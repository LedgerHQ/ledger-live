import { DeviceModelId } from "@ledgerhq/types-devices";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { MOCK_FLEX, MOCK_NANOX } from "@ledgerhq/live-e2e-shared/mockServer/devices";
import {
  disposeMockServerSession,
  provisionMockServerSession,
} from "@ledgerhq/live-e2e-shared/mockServer/session";
import { getLatestFirmwareVersion } from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { device } from "detox";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { launchApp } from "@e2e/helpers/commonHelpers";
import type { TestMetaOptions } from "@e2e/models/testOptions";
import type { PartialFeatures } from "@shared/feature-flags";

const DEVICE_STATUS_FEATURE_FLAGS: PartialFeatures = {
  lwmDeviceStatus: { enabled: true },
  lwmMyWalletDeviceList: { enabled: true },
};

const NANO_X_NAME = "Ledger Nano X";
const FLEX = "Ledger Flex";
/** A known device shows its product name, which joins its words with no-break spaces. */
const NANO_X = /^Ledger[ \u00a0]Nano[ \u00a0]X$/;

/** Boots the app on a mock server session that holds a Nano X and a Flex. */
function setupTwoDevices(): void {
  let session: { baseUrl: string; token: string } | undefined;

  beforeAll(async () => {
    const [nanoXFirmware, flexFirmware] = await Promise.all([
      getLatestFirmwareVersion(DeviceModelId.nanoX),
      getLatestFirmwareVersion(DeviceModelId.europa),
    ]);
    session = await provisionMockServerSession([
      { ...MOCK_NANOX, name: NANO_X_NAME, firmware_version: nanoXFirmware },
      { ...MOCK_FLEX, name: FLEX, firmware_version: flexFirmware },
    ]);

    const port = await launchApp({
      newInstance: true,
      launchArgs: {
        mockServerUrl: session.baseUrl,
        mockServerToken: session.token,
        mockServerModel: DeviceModelId.nanoX,
      },
    });
    await device.reverseTcpPort(port);
    await app.init({ featureFlags: DEVICE_STATUS_FEATURE_FLAGS });
    await app.mainNavigation.waitForWallet40Ready();
  });

  afterAll(async () => {
    if (!session) return;
    try {
      await disposeMockServerSession(session);
    } catch {
      // The session expires on its own. A failed dispose must not hide the spec result.
    }
  });
}

export function runSwitchActiveDeviceTest({ tmsLinks, tags }: TestMetaOptions) {
  setTeamOwner(Team.MY_LEDGER_ONBOARDING);
  describe("Device status", () => {
    setupTwoDevices();

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("Switch the active device - two sessions open", async () => {
      await app.deviceStatus.expectAvatarNotShown();

      await app.mainNavigation.openMyWallet();
      await app.myWallet.tapDevice(NANO_X);
      await app.manager.expectDeviceOpen();
      await app.manager.goBack();
      await app.myWallet.expectDeviceActive(NANO_X);
      await app.myWallet.tapHeaderBack();

      await app.deviceStatus.openSheet();
      await app.deviceStatus.sheet.expectActiveDevice(NANO_X);
      await app.deviceStatus.sheet.expectReady();

      await app.deviceStatus.sheet.connectAvailable(FLEX);
      await app.deviceStatus.sheet.expectActiveDevice(FLEX);
      await app.deviceStatus.sheet.expectConnected(NANO_X);
      await app.deviceStatus.sheet.expectConnected(FLEX);
    });
  });
}
