import { runSwitchActiveDeviceTest } from "@e2e/specs/deviceStatus/deviceStatus";

runSwitchActiveDeviceTest({
  // TODO: replace with the B2CQA test case QA creates for the device status V0.
  tmsLinks: ["B2CQA-TODO"],
  tags: ["@NanoX", "@Flex"],
});
