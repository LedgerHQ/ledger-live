import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddSingleAccountDeviceIntentTest } from "@e2e/specs/addAccount/addAccount";

runAddSingleAccountDeviceIntentTest({
  currency: Currency.BTC,
  tmsLinks: ["B2CQA-7683", "B2CQA-7688"],
  tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@bitcoin", "@family-bitcoin"],
});
