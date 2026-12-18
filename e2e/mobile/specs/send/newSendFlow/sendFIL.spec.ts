import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runNewSendFlowTest } from "@e2e/specs/send/newSendFlow";
import { FF_NEW_SEND_FLOW_ENABLED } from "@e2e/utils/featureFlagUtils";

runNewSendFlowTest({
  transaction: new Transaction({
    accountToDebit: Account.FIL_1,
    accountToCredit: Account.FIL_2,
    amount: "0.0001",
  }),
  // TODO: replace the placeholders with the Xray ids before the PR leaves draft.
  tmsLinks: ["B2CQA-XXXX"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@filecoin", "@family-filecoin"],
  featureFlags: { ...FF_NEW_SEND_FLOW_ENABLED },
  liveConfigOverrides: { config_filecoin_generic_bridge: true },
  liveDataOptions: { useScheme: true },
});
