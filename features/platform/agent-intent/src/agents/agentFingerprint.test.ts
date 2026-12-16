import { agentFingerprint } from "./agentFingerprint";

describe("agentFingerprint", () => {
  it("should show the agent's key as the fingerprint the agent displays", () => {
    expect(
      agentFingerprint("02a9b27632241403a440bf739910c77e84f34060d33e9499b546b93c10130baeaa"),
    ).toBe("6jT9 eRxs owF1 FP");
  });
});
