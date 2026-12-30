import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { deviceUnderTest } from "@ledgerhq/live-e2e-shared/mockServer/devices";
import { withInstallHashes } from "@ledgerhq/live-e2e-shared/mockServer/installedApps";
import {
  disposeMockServerSession,
  provisionMockServerSession,
} from "@ledgerhq/live-e2e-shared/mockServer/session";
import { getDeviceFirmwareVersion } from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { device } from "detox";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { describeIfNotNanoS, launchApp } from "@e2e/helpers/commonHelpers";
import { MockServerDevicePage } from "@e2e/page/mockServerDevice.page";
import {
  FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
  FF_LEDGER_SYNC_DISABLED,
} from "@e2e/utils/featureFlagUtils";
import type { TestMetaOptions } from "@e2e/models/testOptions";

export function runAddAccountMockServerTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  setTeamOwner(coinTeamOwner(Currency.ETH.id), { folder: TestFolder.ACCOUNTS });
  describeIfNotNanoS("Add account - Device Intent (mock server)", () => {
    let mockServer: MockServerDevicePage;
    let session: { baseUrl: string; token: string } | undefined;

    beforeAll(async () => {
      const { modelId, ...deviceConfig } = deviceUnderTest();
      const catalogApps = await withInstallHashes(modelId, [{ name: AppInfos.ETHEREUM.name }]);
      const apps = catalogApps.map(({ name, version, hash }) => {
        if (!version) throw new Error(`App "${name}" has no version`);
        return { name, version, hash };
      });
      // Without a firmware version the mock device answers 6d00 to the OS version query.
      const firmware_version = await getDeviceFirmwareVersion(modelId);
      session = await provisionMockServerSession([{ ...deviceConfig, firmware_version, apps }]);
      mockServer = new MockServerDevicePage(session);

      const port = await launchApp({
        newInstance: true,
        launchArgs: {
          mockServerUrl: session.baseUrl,
          mockServerToken: session.token,
          mockServerModel: modelId,
        },
      });
      await device.reverseTcpPort(port);
      await app.init({
        featureFlags: { ...FF_LEDGER_SYNC_DISABLED, ...FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED },
      });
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

    tmsLinks.forEach(link => $TmsLink(link));
    tags.forEach(tag => $Tag(tag));
    it(`[${Currency.ETH.testLabel}] - Add account - open the app on a mock device`, async () => {
      await app.portfolio.addAccount();
      await app.modularDrawer.selectCurrency(Currency.ETH);
      // The mock device connects at once, so the network tap already starts the endless scan animation.
      await app.addAccountFlow.disableSynchronization();
      await app.modularDrawer.selectNetworkIfAsked(Currency.ETH.name);

      await mockServer.openAppInExecutor({
        isIntentReady: () => app.addAccountFlow.isSelectionVisible(),
      });
      await app.addAccountFlow.waitForAccountsReady();
      await app.addAccountFlow.confirmSelection();
      // Sync stays off: on iOS, turning it back on with a mock device never returns.
      await app.addAccountFlow.waitForAccountsAdded();
      await app.addAccount.tapCloseAddAccountCta();
    });
  });
}
