import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runReceiveFlowCopyTest } from "@e2e/specs/verifyAddress/newReceiveFlow";

runReceiveFlowCopyTest({
  account: Account.BTC_NATIVE_SEGWIT_1,
  copiedLabel: "Copied",
  tmsLinks: ["B2CQA-7015", "B2CQA-7016"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@bitcoin", "@family-bitcoin"],
});
