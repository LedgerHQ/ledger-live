import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runReceiveFlowDeeplinkTest } from "@e2e/specs/verifyAddress/newReceiveFlow";

runReceiveFlowDeeplinkTest({
  account: Account.BTC_NATIVE_SEGWIT_1,
  currencyLong: "bitcoin",
  tmsLinks: ["B2CQA-7007"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@bitcoin", "@family-bitcoin"],
});
