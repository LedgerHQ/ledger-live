import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runReceiveFlowVerifyTest } from "@e2e/specs/verifyAddress/newReceiveFlow";

runReceiveFlowVerifyTest({
  account: Account.BTC_NATIVE_SEGWIT_1,
  tmsLinks: ["B2CQA-7017", "B2CQA-7011"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@bitcoin", "@family-bitcoin"],
});
