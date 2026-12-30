import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddAccountLegacyOnlyTest } from "@e2e/specs/addAccount/addAccount";

runAddAccountLegacyOnlyTest({
  currency: Currency.HBAR,
  tmsLinks: ["B2CQA-7685"],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@hedera", "@family-hedera"],
});
