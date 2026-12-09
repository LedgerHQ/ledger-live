import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { getAccountAddress, liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { buildTags } from "tests/utils/tagsUtils";
import { FF_NEW_RECEIVE_FLOW } from "tests/utils/featureFlagUtils";
import { getSavedAccountAddress } from "tests/utils/userdata";

// Noah's "crypto or bank transfer" choice would come before the receive address dialog.
const featureFlags = { ...FF_NEW_RECEIVE_FLOW, noah: { enabled: false } };

const btcAccount = Account.BTC_NATIVE_SEGWIT_1;

test.describe("Receive flow - with an existing account", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    speculosApp: btcAccount.currency.speculosApp,
    cliCommands: [liveDataCommand(btcAccount)],
    appState: { receiveVerifyHint: { hasSeenReceiveVerifyHint: false } },
    featureFlags,
  });

  test(
    `[${btcAccount.currency.testLabel}] - Receive from the portfolio, copy, verify and get help`,
    {
      tag: buildTags({ currencyId: btcAccount.currency.id }),
      annotation: {
        type: "TMS",
        description: "B2CQA-7009, B2CQA-7012, B2CQA-7015, B2CQA-7016, B2CQA-7017, B2CQA-7021",
      },
    },
    async ({ app, userdataFile }) => {
      await app.portfolio.clickReceiveButton();
      await app.modularDialog.selectAssetByTicker(btcAccount.currency);
      await app.modularDialog.selectNetwork(btcAccount.currency);
      await app.modularDialog.selectAccountByName(btcAccount);
      const receiveAddress = await getSavedAccountAddress(userdataFile, btcAccount);
      await app.receiveAddress.expectAddressShown(receiveAddress);
      await app.receiveAddress.expectVerifyHint();
      await app.receiveAddress.dismissVerifyHint();
      await app.receiveAddress.expectNoVerifyHint();

      await app.receiveAddress.copyAddress();
      await app.receiveAddress.expectAddressCopied(receiveAddress);

      await app.receiveAddress.clickVerify();
      await app.speculos.expectValidAddressDevice(btcAccount, receiveAddress);
      await app.receiveAddress.expectAddressSecurelyDisplayed();
      await app.receiveAddress.closeAddressSecurelyDisplayed();
      await app.receiveAddress.expectAddress(receiveAddress);

      await app.receiveAddress.openHelpPanel();
      await app.receiveAddress.openHelpQuestion("receiveSecurely");
      await app.receiveAddress.expectHelpArticleOpened("receiveSecurely");
    },
  );
});

const xrpAccount = Account.XRP_1;

test.describe("Receive flow - with a new account", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    speculosApp: xrpAccount.currency.speculosApp,
    featureFlags,
  });

  test(
    `[${xrpAccount.currency.testLabel}] - Receive with a new account and its memo card`,
    {
      tag: buildTags({ currencyId: xrpAccount.currency.id }),
      annotation: { type: "TMS", description: "B2CQA-7010, B2CQA-7022, B2CQA-7011" },
    },
    async ({ app }) => {
      await app.portfolio.clickReceiveButton();
      await app.modularDialog.selectAssetByTicker(xrpAccount.currency);
      await app.modularDialog.selectNetwork(xrpAccount.currency);
      await app.scanAccountsDrawer.selectFirstAccount();
      await app.scanAccountsDrawer.clickContinueButton();
      const xrpAddress = await getAccountAddress(xrpAccount);
      await app.receiveAddress.expectAddressShown(xrpAddress);

      await app.receiveAddress.expectMemoCard();
      await app.receiveAddress.openMemoCard();
      await app.receiveAddress.closeMemoPanel();
      await app.receiveAddress.closeDialog();

      await app.mainNavigation.openTargetFromMainNavigation("accounts");
      await app.accounts.navigateToAccountByName(xrpAccount.accountName);
      await app.account.clickReceive();
      await app.receiveAddress.expectAddress(xrpAddress);
    },
  );
});
