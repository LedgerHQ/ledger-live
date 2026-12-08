import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Addresses } from "@ledgerhq/live-e2e-shared/enum/Addresses";
import { SendScenario, sendFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { Transaction } from "@ledgerhq/live-e2e-shared/models/Transaction";
import {
  liveDataCommand,
  liveDataWithRecipientAddressCommand,
} from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { test } from "tests/fixtures/common";
import type { Application } from "tests/page";
import { ownedBy } from "tests/utils/allureUtils";
import { exclusiveLockFor } from "tests/utils/exclusiveLock";
import {
  FF_NEW_SEND_FLOW_FIRST_INTERACTION_BANNER_ENABLED,
  FF_NEW_SEND_FLOW_ZCASH_SHIELDED_ENABLED,
} from "tests/utils/featureFlagUtils";
import {
  openNewSendFromAccount,
  reachAmountStep,
  requireRecipientAddress,
} from "tests/utils/newSendFlowUtils";
import { buildTags } from "tests/utils/tagsUtils";

const account = Account.ZEC_1;
const currency = account.currency;
const amount = "0.001";
const birthdayHeight = "2026-08-01";
const PRIVATE_BALANCE_SYNC_TIMEOUT = 15 * 60 * 1000;

const featureFlags = {
  ...FF_NEW_SEND_FLOW_FIRST_INTERACTION_BANNER_ENABLED,
  ...FF_NEW_SEND_FLOW_ZCASH_SHIELDED_ENABLED,
};
// The Nano S Zcash app (2.4.2) has no shielded support.
const tags = buildTags({ currencyId: currency.id, skipLNS: true });
const owner = ownedBy(coinTeamOwner(currency.id), {
  folder: sendFolder(account),
  scenario: SendScenario.TRANSACTION,
});

type ZcashSendEntry = {
  label: string;
  xrayTicket: string;
  balanceType: "public" | "private";
  recipient: "transparent" | "shielded";
};

const zcashSends: ZcashSendEntry[] = [
  {
    label: "public to public",
    xrayTicket: "B2CQA-6557",
    balanceType: "public",
    recipient: "transparent",
  },
  {
    label: "public to private (shield)",
    xrayTicket: "B2CQA-6558",
    balanceType: "public",
    recipient: "shielded",
  },
  {
    label: "private to public (deshield)",
    xrayTicket: "B2CQA-6560",
    balanceType: "private",
    recipient: "transparent",
  },
  {
    label: "private to private",
    xrayTicket: "B2CQA-6559",
    balanceType: "private",
    recipient: "shielded",
  },
];

async function activatePrivateBalance(app: Application) {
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
  await app.speculos.waitForAppReady(currency.speculosApp);
}

type ReachRecipientStepOptions = {
  app: Application;
  tx: Transaction;
  entry: ZcashSendEntry;
};

type PassRecipientStepOptions = ReachRecipientStepOptions & {
  recipientAddress: string;
};

async function reachRecipientStep(options: ReachRecipientStepOptions) {
  const { app, tx, entry } = options;
  await activatePrivateBalance(app);
  await app.layout.syncAccounts();
  if (entry.balanceType === "private") {
    await app.account.waitForPrivateBalanceUpToDate(PRIVATE_BALANCE_SYNC_TIMEOUT);
  }
  await openNewSendFromAccount({ app, tx });
  if (entry.balanceType === "private") {
    await app.newSendFlow.expectPrivateBalanceFunded();
  }
  await app.newSendFlow.selectBalanceType(entry.balanceType);
}

async function passRecipientStep(options: PassRecipientStepOptions) {
  const { app, tx, entry, recipientAddress } = options;
  if (entry.recipient === "transparent") {
    await app.newSendFlow.typeAddress(recipientAddress);
    await app.newSendFlow.clickOnSendToButton(tx.accountToCredit);
    return;
  }
  await app.newSendFlow.typeAddress(recipientAddress);
  await app.newSendFlow.clickOnSendToButton();
  await app.newSendFlow.confirmSkipMemo();
}

test.describe("Send - new flow - Zcash balance type", owner, () => {
  const tx = new Transaction({ accountToDebit: account, accountToCredit: Account.ZEC_2, amount });

  test.use({
    speculosApp: currency.speculosApp,
    cliCommands: [liveDataCommand(account)],
    featureFlags,
  });

  test(
    `[${currency.testLabel}] - Send - balance type step`,
    { tag: tags, annotation: { type: "TMS", description: "B2CQA-6556" } },
    async ({ app }) => {
      await activatePrivateBalance(app);
      await openNewSendFromAccount({ app, tx });
      await app.newSendFlow.expectBalanceTypeOptions();

      await app.newSendFlow.selectBalanceType("public");
      await app.newSendFlow.expectRecipientStepVisible();
      await app.newSendFlow.expectSelectedBalanceType(account.accountName, "public");

      await app.newSendFlow.goBack();
      await app.newSendFlow.expectBalanceTypeOptions();

      await app.newSendFlow.selectBalanceType("private");
      await app.newSendFlow.expectRecipientStepVisible();
      await app.newSendFlow.expectSelectedBalanceType(account.accountName, "private");
    },
  );
});

for (const entry of zcashSends) {
  const tx = new Transaction({
    accountToDebit: account,
    accountToCredit: entry.recipient === "transparent" ? Account.ZEC_2 : account,
    amount,
  });
  const sendLock = exclusiveLockFor({ broadcastAccounts: [account] });
  const signsTransparentSend = entry.balanceType === "public" && entry.recipient === "transparent";

  test.describe("Send - new flow - Zcash shielded", { lock: sendLock.names, ...owner }, () => {
    test.use({
      speculosApp: currency.speculosApp,
      cliCommands: [
        entry.recipient === "transparent"
          ? liveDataWithRecipientAddressCommand(tx)
          : liveDataCommand(account),
      ],
      featureFlags,
      ...sendLock.fixtures,
    });

    test(
      `[${currency.testLabel}] - Send - ${entry.label}`,
      { tag: tags, annotation: { type: "TMS", description: entry.xrayTicket } },
      async ({ app }) => {
        if (entry.balanceType === "private") {
          test.setTimeout(test.info().timeout + PRIVATE_BALANCE_SYNC_TIMEOUT);
        }
        const recipientAddress =
          entry.recipient === "transparent"
            ? requireRecipientAddress(tx)
            : Addresses.ZEC_1_SHIELDED_ADDRESS;
        if (signsTransparentSend) {
          await reachAmountStep({ app, tx, balanceType: entry.balanceType });
        } else {
          await reachRecipientStep({ app, tx, entry });
          await passRecipientStep({ app, tx, entry, recipientAddress });
        }

        await app.newSendFlow.fillCryptoAmount(tx.amount);
        await app.newSendFlow.clickReview();
        await app.newSendFlow.waitForSignature();
        if (signsTransparentSend) {
          await app.speculos.signSendTransaction(tx);
        } else {
          await app.speculos.signZcashShieldedSend(tx, recipientAddress);
        }
        await app.newSendFlow.waitForSuccessConfirmation();

        if (entry.recipient === "transparent") {
          await app.newSendFlow.clickViewDetails();
          await app.sendDrawer.addressValueIsVisible(tx.accountToCredit.address);
        }
      },
    );
  });
}
