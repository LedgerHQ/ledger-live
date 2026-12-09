import invariant from "invariant";
import {
  buildSeededContacts,
  generateContactName,
  type ContactSeed,
} from "@ledgerhq/live-e2e-shared/contacts";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { SendScenario, sendFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { Account, TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { TransactionType } from "@ledgerhq/live-e2e-shared/models/Transaction";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { declareBroadcastAccounts } from "@e2e/helpers/exclusiveLock";
import { importContacts } from "@e2e/bridge/server";
import type { RunSendTestBaseOptions } from "@e2e/specs/send/send";
import { FF_LWM_CONTACTS_ENABLED, FF_NEW_SEND_FLOW_ENABLED } from "@e2e/utils/featureFlagUtils";
import { CONTACTS_INTRODUCTION_DISMISSED_SETTINGS } from "@e2e/utils/userdata";

const SEND_VIA_CONTACT_MAIN_ADDRESS_ID = "e2e-send-via-contact-main";

type Contacts = { sendViaContact: ContactSeed; retrieval: ContactSeed };

function buildContacts(transaction: TransactionType, retrievalAddress: string): Contacts {
  const recipientAddress = transaction.accountToCredit.address;
  const neverSelectedSecondAddress = transaction.accountToDebit.address;
  invariant(recipientAddress, "Recipient address is not set");
  invariant(neverSelectedSecondAddress, "Debit account address is not set");
  const currencyId = transaction.accountToCredit.currency.id;

  return {
    sendViaContact: {
      id: "e2e-contact-send-via-contact",
      name: generateContactName(),
      addresses: [
        {
          id: SEND_VIA_CONTACT_MAIN_ADDRESS_ID,
          currencyId,
          label: "Main",
          address: recipientAddress,
        },
        {
          id: "e2e-send-via-contact-spare",
          currencyId,
          label: "Spare",
          address: neverSelectedSecondAddress,
        },
      ],
    },
    retrieval: {
      id: "e2e-contact-retrieval",
      name: generateContactName(),
      addresses: [
        { id: "e2e-retrieval-main", currencyId, label: "Main", address: retrievalAddress },
      ],
    },
  };
}

async function initApp(
  transaction: TransactionType,
  retrievalAccount: Account | TokenAccount,
): Promise<Contacts> {
  let retrievalAddress: string | undefined;

  await app.init({
    speculosApp: transaction.accountToDebit.currency.speculosApp,
    settings: CONTACTS_INTRODUCTION_DISMISSED_SETTINGS,
    featureFlags: {
      ...FF_NEW_SEND_FLOW_ENABLED,
      ...FF_LWM_CONTACTS_ENABLED,
    },
    cliCommands: [
      async (userdataPath?: string) => {
        await liveDataWithAddressCommand(transaction.accountToDebit)(userdataPath);
        transaction.accountToCredit.address = await getAccountAddress(transaction.accountToCredit);
        transaction.recipientAddress = transaction.accountToCredit.address;
        retrievalAddress = await getAccountAddress(retrievalAccount);
      },
    ],
  });
  await app.mainNavigation.waitForWallet40Ready();

  invariant(retrievalAddress, "Retrieval account address is not set");
  const contacts = buildContacts(transaction, retrievalAddress);
  await importContacts(buildSeededContacts([contacts.sendViaContact, contacts.retrieval]));

  return contacts;
}

type RunNewSendFlowContactsTestOptions = RunSendTestBaseOptions & {
  spareAddress: string;
  retrievalAccount: Account | TokenAccount;
};

export function runNewSendFlowContactsTest(options: RunNewSendFlowContactsTestOptions) {
  const { transaction, spareAddress, retrievalAccount, tmsLinks, tags } = options;
  declareBroadcastAccounts(transaction.accountToDebit);
  setTeamOwner(Team.COIN_INTEGRATION, {
    folder: sendFolder(transaction.accountToDebit),
    scenario: SendScenario.ADDRESS_BOOK,
  });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));

  const label = transaction.accountToDebit.currency.testLabel;
  let contacts: Contacts;

  describe("Send - new flow - Address Book", () => {
    beforeAll(async () => {
      contacts = await initApp(transaction, retrievalAccount);
    });

    it(`[${label}] - Send - via contact`, async () => {
      const { sendViaContact } = contacts;

      await app.send.navigateToSendScreen(transaction.accountToDebit);
      await app.newSend.typeRecipientNewFlow(sendViaContact.name);
      await app.newSend.selectContactFromSearchResults(sendViaContact.id);
      await app.newSend.selectContactAddress(SEND_VIA_CONTACT_MAIN_ADDRESS_ID);
      await app.newSend.expectAmountStepContact(sendViaContact.name);

      await app.newSend.setAmountAndReviewNewFlow(transaction.amount);
      await app.newSend.waitForSignature();
      await app.speculos.signSendTransaction(transaction);
      await app.newSend.tapViewTransaction();

      await app.operationDetails.waitForOperationDetails();
      await app.operationDetails.checkAccount(transaction.accountToDebit.accountName);
      await app.operationDetails.checkRecipientAddress(transaction.accountToCredit);
      await app.operationDetails.checkTransactionType("OUT");
    });

    it(`[${label}] - Send - contact retrieval and add contact availability`, async () => {
      const { retrieval } = contacts;
      const retrievalAddress = retrieval.addresses[0]?.address;
      invariant(retrievalAddress, "Retrieval contact address is not set");

      await app.send.navigateToSendScreen(transaction.accountToDebit);

      await app.newSend.typeRecipientNewFlow(retrievalAddress);
      await app.newSend.expectMatchedContactCard(retrieval.name);
      await app.newSend.clearRecipientNewFlow();

      await app.newSend.typeRecipientNewFlow(retrieval.name);
      await app.newSend.expectMatchedContactCard(retrieval.name);
      await app.newSend.clearRecipientNewFlow();

      if (retrievalAccount.ensName) {
        await app.newSend.typeRecipientNewFlow(retrievalAccount.ensName);
        await app.newSend.expectMatchedContactCard(retrieval.name);
        await app.newSend.clearRecipientNewFlow();
      }

      await app.newSend.typeRecipientNewFlow(spareAddress);
      await app.newSend.expectAddContactEnabled();
    });
  });
}
