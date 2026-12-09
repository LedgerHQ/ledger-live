import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runNewSendFlowAleoTest } from "@e2e/specs/send/newSendFlow";

runNewSendFlowAleoTest({
  tmsLinks: ["B2CQA-6703"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@aleo", "@family-aleo"],
  balanceType: "public",
  transaction: new Transaction({
    accountToDebit: Account.ALEO_1,
    accountToCredit: Account.ALEO_2,
    amount: "0.000001",
  }),
});
