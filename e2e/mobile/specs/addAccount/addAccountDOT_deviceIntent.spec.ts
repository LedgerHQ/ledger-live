import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { runAddAccountDeviceIntentTest } from "@e2e/specs/addAccount/addAccount";

runAddAccountDeviceIntentTest({
  currency: Currency.DOT,
  tmsLinks: ["B2CQA-7683"],
  tags: [
    "@NanoSP",
    "@LNS",
    "@NanoX",
    "@Stax",
    "@Flex",
    "@NanoGen5",
    `@polkadot`,
    `@family-polkadot`,
  ],
});
