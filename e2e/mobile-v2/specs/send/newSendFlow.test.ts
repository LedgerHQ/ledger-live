import { getEnvs } from "@e2e-mobile/bridge/server";
import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { FF_NEW_SEND_FLOW_ENABLED } from "@e2e-mobile/utils/featureFlags";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import {
  getAccountAddress,
  liveDataWithAddressCommand,
} from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { SendScenario, sendFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import type { TransactionType } from "@ledgerhq/live-e2e-shared/models/Transaction";

type NewSendFlowTokenTestOptions = {
  transaction: TransactionType;
  tmsLinks: string[];
  tags: string[];
};

export function runNewSendFlowTokenTest(options: NewSendFlowTokenTestOptions) {
  const { transaction, tmsLinks, tags } = options;
  const { accountToDebit, accountToCredit } = transaction;

  describe("New Send Flow - Token Send", () => {
    before(async () => {
      await InitializationManager.initialize({
        speculosApp: accountToDebit.currency.speculosApp,
        featureFlags: FF_NEW_SEND_FLOW_ENABLED,
        cliCommands: [
          liveDataWithAddressCommand(accountToDebit),
          async () => {
            accountToCredit.address = await getAccountAddress(accountToCredit);
            transaction.recipientAddress = accountToCredit.address;
          },
        ],
      });
      const envs = await getEnvs();
      if (!envs || JSON.parse(envs).DISABLE_TRANSACTION_BROADCAST !== true) {
        throw new Error("Token send requires DISABLE_TRANSACTION_BROADCAST to be enabled");
      }
      await pages.mainNavigation.waitForWallet40Ready();
    });

    it(`[${accountToDebit.currency.testLabel}] - Send`, async () => {
      await setTeamOwner(coinTeamOwner(accountToDebit.currency.id), {
        folder: sendFolder(accountToDebit),
        scenario: SendScenario.TRANSACTION,
      });
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      const { parentAccount } = accountToDebit;
      if (!parentAccount) {
        throw new Error(`${accountToDebit.accountName} has no parent account`);
      }
      await pages.newSend.navigateToTokenSendScreen(parentAccount.accountName, accountToDebit);
      await pages.newSend.setRecipientAndContinueNewFlow({
        address: accountToCredit.address,
        memoTag: transaction.memoTag,
      });
      await pages.newSend.setAmountAndReviewNewFlow(transaction.amount);
      await pages.newSend.waitForSignature();
      await pages.speculos.signSendTransaction(transaction);
      await pages.newSend.waitForSuccessConfirmation();
      await pages.newSend.tapViewTransaction();
      await pages.operationDetails.waitForOperationDetails();
      await pages.operationDetails.checkAccount(accountToDebit.currency.name);
      await pages.operationDetails.checkRecipientAddress(accountToCredit);
      await pages.operationDetails.checkTransactionType("OUT");
    });
  });
}
