import { runRevampedPasswordUnlockTest } from "@e2e-mobile/specs/settings/settings.test";

runRevampedPasswordUnlockTest({
  tmsLinks: ["B2CQA-1763"],
  tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@smoke"],
});
