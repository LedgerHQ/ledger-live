import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runReceiveFlowMemoTest } from "@e2e/specs/verifyAddress/newReceiveFlow";

runReceiveFlowMemoTest({
  account: Account.XRP_1,
  tmsLinks: ["B2CQA-7022"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@ripple", "@family-xrp"],
});
