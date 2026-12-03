import { parseAgentIconRef } from "./agentAvatar";

describe("parseAgentIconRef", () => {
  it("should read the shape and palette of an agent mark", () => {
    expect(parseAgentIconRef("agent-mark:v1:15:6")).toEqual({ shape: 15, palette: 6 });
  });

  it.each([
    ["no icon", undefined],
    ["another icon scheme", "emoji:robot"],
    ["a shape the design does not have", "agent-mark:v1:16:1"],
    ["a palette the design does not have", "agent-mark:v1:1:7"],
    ["shape 0", "agent-mark:v1:0:1"],
  ])("should give no avatar for %s", (_, iconRef) => {
    expect(parseAgentIconRef(iconRef)).toBeUndefined();
  });
});
