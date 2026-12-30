import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddAccountDeviceIntentTest } from "@e2e/specs/addAccount/addAccount";

runAddAccountDeviceIntentTest({
  currency: Currency.SOL,
  tmsLinks: ["B2CQA-7683", "B2CQA-7688"],
  tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5", `@solana`, `@family-solana`],
});
