import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddAccountTest } from "@e2e/specs/addAccount/addAccount";

runAddAccountTest({
  currency: Currency.FIL,
  // TODO: replace the placeholders with the Xray ids before the PR leaves draft.
  tmsLinks: ["B2CQA-XXXX"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@filecoin", "@family-filecoin"],
  liveConfigOverrides: { config_filecoin_generic_bridge: true },
});
