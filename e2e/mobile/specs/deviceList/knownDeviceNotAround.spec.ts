import { runKnownDeviceNotAroundTest } from "@e2e/specs/deviceList/deviceList";

const testConfig = {
  tmsLinks: ["B2CQA-7707"],
  tags: ["@NanoX", "@Stax", "@Flex", "@NanoGen5"],
};

runKnownDeviceNotAroundTest(testConfig);
