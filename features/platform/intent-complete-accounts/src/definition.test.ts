import { scanAccountsIntentJob } from "@features/platform-intent-scan-accounts";
import { createCompleteAccountsIntentDefinition } from "./definition";

describe("createCompleteAccountsIntentDefinition", () => {
  it("reuses the scan job under the completion label", () => {
    const definition = createCompleteAccountsIntentDefinition<{ readonly id: string }>();

    expect(definition.label).toBe("Complete accounts");
    expect(definition.job).toBe(scanAccountsIntentJob);
    expect(definition.requiresConnectedDevice).toBe(true);
    expect(definition.delegateDeviceLockStateHandlingToExecutor).toBe(true);
  });
});
