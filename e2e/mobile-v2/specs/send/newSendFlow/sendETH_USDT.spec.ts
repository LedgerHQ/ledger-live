import { TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Transaction } from "@ledgerhq/live-e2e-shared/models/Transaction";
import { runNewSendFlowTokenTest } from "@e2e-mobile/specs/send/newSendFlow.test";
import { FF_NEW_SEND_FLOW_ENABLED } from "@e2e-mobile/utils/featureFlags";

runNewSendFlowTokenTest({
  transaction: new Transaction({
    accountToDebit: TokenAccount.ETH_USDT_1,
    accountToCredit: TokenAccount.ETH_USDT_3,
    amount: "0.01",
  }),
  tmsLinks: ["B2CQA-6111"],
  tags: [
    "@NanoSP",
    "@LNS",
    "@NanoX",
    "@Stax",
    "@Flex",
    "@NanoGen5",
    "@smoke",
    "@ethereum",
    "@family-evm",
  ],
  featureFlags: { ...FF_NEW_SEND_FLOW_ENABLED },
});
