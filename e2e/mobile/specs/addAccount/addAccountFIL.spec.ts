import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddAccountTest } from "@e2e/specs/addAccount/addAccount";

runAddAccountTest({
  currency: Currency.FIL,
  tmsLinks: ["B2CQA-7326"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@filecoin", "@family-filecoin"],
  liveConfigOverrides: { config_filecoin_generic_bridge: true },
});
