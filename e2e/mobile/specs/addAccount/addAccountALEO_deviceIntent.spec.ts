import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddAccountViewKeyDeviceIntentTest } from "@e2e/specs/addAccount/addAccount";

runAddAccountViewKeyDeviceIntentTest({
  currency: Currency.ALEO,
  tmsLinks: ["B2CQA-7683", "B2CQA-7688"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@aleo", "@family-aleo"],
});
