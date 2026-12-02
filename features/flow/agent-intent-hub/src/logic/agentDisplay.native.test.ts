import { agentSourceLabel } from "./agentDisplay";

describe("agentSourceLabel", () => {
  it("should label a known source", () => {
    expect(agentSourceLabel("openclaw")).toBe("OpenClaw");
  });

  it("should keep an unknown source as is", () => {
    expect(agentSourceLabel("my-bot")).toBe("my-bot");
  });
});
