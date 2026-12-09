import { formatAgentIconRef, parseAgentIconRef, pickAgentAvatar } from "./agentAvatar";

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

describe("formatAgentIconRef", () => {
  it("should write the icon ref that parseAgentIconRef reads back", () => {
    const avatar = { shape: 15, palette: 6 };

    expect(parseAgentIconRef(formatAgentIconRef(avatar))).toEqual(avatar);
  });
});

describe("pickAgentAvatar", () => {
  const first = () => 0;

  it("should pick the first combination when no agent holds one", () => {
    expect(pickAgentAvatar([], first)).toEqual({ shape: 1, palette: 1 });
  });

  it("should pick an unused palette and shape before reusing one", () => {
    const taken = [
      { shape: 1, palette: 1 },
      { shape: 2, palette: 2 },
    ];

    expect(pickAgentAvatar(taken, first)).toEqual({ shape: 3, palette: 3 });
  });

  it("should pick among the least used combinations at random", () => {
    const picks = new Set(
      [0, 0.5, 0.999].map(value => formatAgentIconRef(pickAgentAvatar([], () => value))),
    );

    expect(picks.size).toBe(3);
  });
});
