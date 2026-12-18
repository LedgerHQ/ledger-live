import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runReceiveFlowVerifyTest } from "@e2e/specs/verifyAddress/newReceiveFlow";

runReceiveFlowVerifyTest({
  account: Account.FIL_1,
  // TODO: replace the placeholders with the Xray ids before the PR leaves draft.
  tmsLinks: ["B2CQA-XXXX"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@filecoin", "@family-filecoin"],
  liveConfigOverrides: { config_filecoin_generic_bridge: true },
  useScheme: true,
});
