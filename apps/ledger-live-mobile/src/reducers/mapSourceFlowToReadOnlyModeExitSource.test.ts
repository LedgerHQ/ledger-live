import { mapSourceFlowToReadOnlyModeExitSource } from "./mapSourceFlowToReadOnlyModeExitSource";

describe("mapSourceFlowToReadOnlyModeExitSource", () => {
  it.each(["debug", "onboarding"] as const)(
    "does not exit read-only mode for the %s source flow",
    sourceFlow => {
      expect(mapSourceFlowToReadOnlyModeExitSource(sourceFlow)).toBeNull();
      expect(mapSourceFlowToReadOnlyModeExitSource(sourceFlow, true)).toBeNull();
    },
  );

  it("attributes the Ledger Sync source flow to wallet_sync", () => {
    expect(mapSourceFlowToReadOnlyModeExitSource("ledger_sync")).toBe("wallet_sync");
  });

  it("attributes the sync onboarding flow to sync_onboarding", () => {
    expect(mapSourceFlowToReadOnlyModeExitSource("receive", true)).toBe("sync_onboarding");
  });

  it("attributes any other source flow to device_connection", () => {
    expect(mapSourceFlowToReadOnlyModeExitSource("send")).toBe("device_connection");
    expect(mapSourceFlowToReadOnlyModeExitSource("receive")).toBe("device_connection");
  });
});
