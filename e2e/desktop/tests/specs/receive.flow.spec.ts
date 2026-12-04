import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { buildTags } from "tests/utils/tagsUtils";
import { FF_NEW_RECEIVE_FLOW } from "tests/utils/featureFlagUtils";

// Noah's "crypto or bank transfer" choice would come before the receive address dialog.
const featureFlags = { ...FF_NEW_RECEIVE_FLOW, noah: { enabled: false } };

const btcAccount = Account.BTC_NATIVE_SEGWIT_1;

test.describe("Receive flow - with an existing account", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    speculosApp: btcAccount.currency.speculosApp,
    cliCommands: [liveDataCommand(btcAccount)],
    featureFlags,
  });

  test(
    `[${btcAccount.currency.testLabel}] - Receive from the portfolio`,
    {
      tag: buildTags({ currencyId: btcAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7009, B2CQA-7012" },
    },
    async ({ app }) => {
      await app.portfolio.clickReceiveButton();
      await app.modularDialog.selectAssetByTicker(btcAccount.currency);
      await app.modularDialog.selectNetwork(btcAccount.currency);
      await app.modularDialog.selectAccountByName(btcAccount);
      await app.receiveAddress.expectAddressShown();
      await app.receiveAddress.expectNoMemoCard();
    },
  );

  test(
    `[${btcAccount.currency.testLabel}] - Receive with a new account`,
    {
      tag: buildTags({ currencyId: btcAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7010" },
    },
    async ({ app }) => {
      await app.portfolio.clickReceiveButton();
      await app.modularDialog.selectAssetByTicker(btcAccount.currency);
      await app.modularDialog.selectNetwork(btcAccount.currency);
      await app.modularDialog.clickOnAddAnExistingAccount();
      await app.scanAccountsDrawer.selectFirstAccount();
      await app.scanAccountsDrawer.clickContinueButton();
      await app.receiveAddress.expectAddressShown();
    },
  );

  test(
    `[${btcAccount.currency.testLabel}] - Open a help article`,
    {
      tag: buildTags({ currencyId: btcAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7021" },
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.navigateToAccountByName(btcAccount.accountName);
      await app.account.clickReceive();
      await app.receiveAddress.expectAddressShown();
      await app.receiveAddress.openHelpPanel();
      await app.receiveAddress.openHelpQuestion("receiveSecurely");
      await app.receiveAddress.expectHelpArticleOpened("receiveSecurely");
    },
  );
});

test.describe("Receive flow - verify hint", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    speculosApp: btcAccount.currency.speculosApp,
    cliCommands: [liveDataCommand(btcAccount)],
    appState: { receiveVerifyHint: { hasSeenReceiveVerifyHint: false } },
    featureFlags,
  });

  test(
    `[${btcAccount.currency.testLabel}] - Copy the address and dismiss the verify hint`,
    {
      tag: buildTags({ currencyId: btcAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7015, B2CQA-7016" },
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.navigateToAccountByName(btcAccount.accountName);
      await app.account.clickReceive();
      await app.receiveAddress.expectVerifyHint();
      await app.receiveAddress.dismissVerifyHint();
      await app.receiveAddress.expectNoVerifyHint();
      await app.receiveAddress.copyAddress();
      await app.receiveAddress.expectAddressCopied();
    },
  );

  test(
    `[${btcAccount.currency.testLabel}] - Verify the address on the device`,
    {
      tag: buildTags({ currencyId: btcAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7017, B2CQA-7011" },
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.navigateToAccountByName(btcAccount.accountName);
      await app.account.clickReceive();
      await app.receiveAddress.expectVerifyHint();
      const displayedAddress = await app.receiveAddress.getAddressDisplayed();
      await app.receiveAddress.clickVerify();
      await app.speculos.expectValidAddressDevice(btcAccount, displayedAddress);
      await app.receiveAddress.expectAddressSecurelyDisplayed();
      await app.receiveAddress.closeAddressSecurelyDisplayed();
      await app.receiveAddress.expectAddress(displayedAddress);
      await app.receiveAddress.expectNoVerifyHint();
    },
  );
});

const xrpAccount = Account.XRP_1;

test.describe("Receive flow - XRP memo", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    speculosApp: xrpAccount.currency.speculosApp,
    cliCommands: [liveDataCommand(xrpAccount)],
    featureFlags,
  });

  test(
    `[${xrpAccount.currency.testLabel}] - Memo card`,
    {
      tag: buildTags({ currencyId: xrpAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7022" },
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.navigateToAccountByName(xrpAccount.accountName);
      await app.account.clickReceive();
      await app.receiveAddress.expectMemoCard();
      await app.receiveAddress.openMemoCard();
      await app.receiveAddress.closeMemoPanel();
      await app.receiveAddress.expectAddressShown();
    },
  );
});
