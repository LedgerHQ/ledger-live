import { runUnseededOpenRecoverToRestoreTest } from "@e2e/specs/onboarding/deviceOnboarding";

const testConfig = {
  tmsLinks: [],
  tags: ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
};

runUnseededOpenRecoverToRestoreTest(testConfig);
