import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import {
  runReceiveBlockedOnLNSTest,
  runVerifyAddressTest,
} from "@e2e/specs/verifyAddress/verifyAddress";

runVerifyAddressTest({
  account: Account.ZEC_1,
  tmsLinks: ["B2CQA-6605"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@zcash", "@family-zcash"],
  legacyReceiveOnly: true,
});

runReceiveBlockedOnLNSTest({
  account: Account.ZEC_1,
  tmsLinks: ["B2CQA-6605"],
  tags: ["@LNS", "@zcash", "@family-zcash"],
});
