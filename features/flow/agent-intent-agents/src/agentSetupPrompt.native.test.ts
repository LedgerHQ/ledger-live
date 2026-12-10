import { buildAgentSetupPrompt } from "./agentSetupPrompt";

describe("buildAgentSetupPrompt", () => {
  it("should point the agent at the host of an https app and ask for the Ledger Wallet link", () => {
    expect(buildAgentSetupPrompt("https://app.agents.ledger.com/")).toBe(
      "Use the latest Ledger wallet-cli (npm package @ledgerhq/wallet-cli) and its agent skill with `wallet-cli skill install --force`, then follow the skill's Agent Intent section to enroll an agent with the app at app.agents.ledger.com. I'm on Ledger Wallet mobile: when you send me the enrollment link, replace `https://app.agents.ledger.com` at its start with `ledgerwallet://agent-intent` and keep the rest (`/agents/new?...`) exactly as printed, so it opens in Ledger Wallet.",
    );
  });

  it("should keep the scheme and port of an http app in both sentences", () => {
    const prompt = buildAgentSetupPrompt("http://localhost:5173/");

    expect(prompt).toContain(" with the app at http://localhost:5173. ");
    expect(prompt).toContain(
      " replace `http://localhost:5173` at its start with `ledgerwallet://agent-intent` ",
    );
  });

  it("should reject an app URL that is not http(s)", () => {
    expect(() => buildAgentSetupPrompt("ftp://app.agents.ledger.com")).toThrow(
      'The Agent Intent app URL must be http(s), got "ftp://app.agents.ledger.com".',
    );
  });
});
