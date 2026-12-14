import { runBuyNowRedirectTest } from "@e2e/specs/myLedger/myLedger";

const testConfig = {
  tmsLinks: ["B2CQA-2357"],
  tags: ["@NanoX"],
};

runBuyNowRedirectTest(testConfig);
