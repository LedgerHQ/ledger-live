import { agentSourceLabel } from "./agentDisplay";

describe("agentSourceLabel", () => {
  it("should label a known source", () => {
    expect(agentSourceLabel("openclaw")).toBe("OpenClaw");
  });

  it("should keep an unknown source as is", () => {
    expect(agentSourceLabel("my-bot")).toBe("my-bot");
  });

  it.each(["constructor", "toString", "__proto__"])(
    "should keep the unknown source %s as is",
    source => {
      expect(agentSourceLabel(source)).toBe(source);
    },
  );
});
