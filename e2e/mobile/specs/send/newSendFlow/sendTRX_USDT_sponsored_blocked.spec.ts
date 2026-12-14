import { allure } from "jest-allure2-reporter/api";
import { TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runNewSendFlowSponsoredBlockedTest } from "@e2e/specs/send/newSendFlowSponsored";

// No @LNS: its Tron app has no Tronify service page.
allure.issue("LIVE-42150");
runNewSendFlowSponsoredBlockedTest({
  transaction: new Transaction({
    accountToDebit: TokenAccount.TRX_USDT,
    accountToCredit: TokenAccount.TRX_USDT_2,
    amount: "1",
  }),
  tmsLinks: ["B2CQA-7173"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@tron", "@family-tron"],
});
