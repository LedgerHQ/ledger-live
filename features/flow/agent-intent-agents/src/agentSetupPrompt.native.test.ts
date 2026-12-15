import { buildAgentSetupPrompt } from "./agentSetupPrompt";

describe("buildAgentSetupPrompt", () => {
  it("should point the agent at the host of an https app", () => {
    expect(buildAgentSetupPrompt("https://app.agents.ledger.com/")).toBe(
      "Use the latest Ledger wallet-cli (npm package @ledgerhq/wallet-cli) and its agent skill with `wallet-cli skill install --force`, then follow the skill's Agent Intent section to enroll an agent with the app at app.agents.ledger.com.",
    );
  });

  it("should keep the scheme of an http app", () => {
    expect(buildAgentSetupPrompt("http://localhost:5173/")).toMatch(
      / with the app at http:\/\/localhost:5173\.$/,
    );
  });

  it("should reject an app URL that is not http(s)", () => {
    expect(() => buildAgentSetupPrompt("ftp://app.agents.ledger.com")).toThrow(
      'The Agent Intent app URL must be http(s), got "ftp://app.agents.ledger.com".',
    );
  });
});
