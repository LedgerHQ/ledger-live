import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { FF_NEW_SEND_FLOW_DISABLED } from "@e2e-mobile/utils/featureFlags";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { liveDataWithRecipientAddressCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import type { TransactionType } from "@ledgerhq/live-e2e-shared/models/Transaction";

type RunSendValidAddressTestOptions = {
  transaction: TransactionType;
  tmsLinks: string[];
  scenario: string;
  tags: string[];
};

export function runSendValidAddressTest(options: RunSendValidAddressTestOptions) {
  const { transaction, tmsLinks, scenario, tags } = options;
  const { accountToDebit } = transaction;

  describe("Send - valid address input", () => {
    before(async () => {
      await InitializationManager.initialize({
        speculosApp: accountToDebit.currency.speculosApp,
        featureFlags: FF_NEW_SEND_FLOW_DISABLED,
        cliCommands: [liveDataWithRecipientAddressCommand(transaction, { useScheme: true })],
      });

      await pages.mainNavigation.waitForWallet40Ready();
    });

    it(`[${accountToDebit.currency.testLabel}] - Send - valid address - ${scenario}`, async () => {
      await setTeamOwner(coinTeamOwner(accountToDebit.currency.id), {
        folder: TestFolder.LEGACY_TESTS,
      });
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      const recipientAddress = transaction.accountToCredit.address;
      if (!recipientAddress) {
        throw new Error("Recipient address is not set");
      }

      await pages.account.navigateToSendScreen(accountToDebit);
      await pages.send.setRecipient({ address: recipientAddress, memoTag: transaction.memoTag });
      await pages.send.expectSendRecipientSuccess();
      await pages.send.recipientContinue(transaction.memoTag);
      await pages.send.setAmountAndContinue(transaction.amount);

      const amountWithCode = transaction.amount + " " + transaction.accountToCredit.currency.ticker;
      await pages.send.expectSummaryAmount(amountWithCode);
      await pages.send.expectSummaryRecipient(recipientAddress);
      await pages.send.expectSummaryMemoTag(transaction.memoTag);
    });
  });
}
