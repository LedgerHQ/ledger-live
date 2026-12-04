import agentIntentSigning from "./agentIntentSigning";

const SENDER = "d8da6bf26964af9d7eed9e03e53415d37aa96045";

describe("agentIntentSigning.isSender", () => {
  it.each([
    ["a prefixed address", `0x${SENDER}`],
    ["an uppercase prefix", `0X${SENDER}`],
    ["a checksummed address", "0xD8dA6BF26964aF9D7eEd9e03E53415D37aA96045"],
  ])("should match the bare lowercase sender for %s", (_name, address) => {
    expect(agentIntentSigning.isSender(address, SENDER)).toBe(true);
  });

  it("should match a prefixed sender", () => {
    expect(agentIntentSigning.isSender(SENDER, `0x${SENDER}`)).toBe(true);
  });

  it("should not match another address", () => {
    expect(agentIntentSigning.isSender(`0x${SENDER}`, "a".repeat(40))).toBe(false);
  });
});
