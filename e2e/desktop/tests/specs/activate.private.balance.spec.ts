import { test } from "tests/fixtures/common";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { ownedBy } from "tests/utils/allureUtils";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Addresses } from "@ledgerhq/live-e2e-shared/enum/Addresses";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { buildTags } from "tests/utils/tagsUtils";
import { isNewReceiveFlowEnabled } from "tests/utils/featureFlagUtils";

const account = Account.ZEC_1;
const xrayTicket = "B2CQA-4300";
const birthdayHeight = "2026-08-01";

const owner = ownedBy(coinTeamOwner(account.currency.id), { folder: TestFolder.ACCOUNTS });
test.describe("Activate private balance", owner, () => {
  test.use({
    speculosApp: account.currency.speculosApp,
    cliCommands: [liveDataCommand(account)],
    featureFlags: { zcashShielded: { enabled: true } },
  });

  test(
    `[${account.currency.testLabel}] - Activate private balance`,
    {
      // The Nano S Zcash app (2.4.2) cannot export a UFVK.
      tag: buildTags({ currencyId: account.currency.id, skipLNS: true }),
      annotation: { type: "TMS", description: xrayTicket },
    },
    async ({ app, page }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.navigateToAccountByName(account.accountName);
      await app.account.expectAccountVisibility(account.accountName);

      await app.account.clickShowBalance();
      await app.privateBalance.expectModalVisibility();
      await app.privateBalance.editBirthdayHeight(birthdayHeight);
      await app.privateBalance.clickContinue();
      await app.privateBalance.clickContinue();
      await app.speculos.exportUfvk(account);
      await app.privateBalance.confirmUfvkExportedFromDevice();
      await app.privateBalance.close();
      await app.speculos.waitForAppReady(account.currency.speculosApp);

      // The Receive step must now show the private address block, carrying the
      // address derived from the UFVK that was just exported from the device.
      await app.account.clickReceive();
      if (await isNewReceiveFlowEnabled(page)) {
        await app.receiveAddress.selectAddressOption("shielded");
        await app.receiveAddress.expectAddress(Addresses.ZEC_1_SHIELDED_ADDRESS);
        return;
      }
      await app.receive.continue();
      await app.receive.expectPrivateAddressBlockVisible();
      // Compare against the address the device derives for the shared QA seed,
      // not against whatever the UI just rendered: this is what makes the spec
      // assert the export-to-receive linkage rather than its own output.
      await app.receive.expectValidPrivateAddress(Addresses.ZEC_1_SHIELDED_ADDRESS);
    },
  );
});
