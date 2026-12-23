import {
  type AgentAvatar,
  formatAgentIconRef,
  parseAgentIconRef,
  pickAgentAvatar,
  pickAnotherAgentAvatar,
} from "./agentAvatar";
import { AGENT_MARK_PALETTES, AGENT_MARK_SHAPES } from "./agentMarkDesign";

const first = () => 0;
const key = ({ shape, palette }: AgentAvatar) => `${shape}:${palette}`;
const everyAvatar = AGENT_MARK_PALETTES.flatMap((_, paletteIndex) =>
  AGENT_MARK_SHAPES.map((__, shapeIndex) => ({ shape: shapeIndex + 1, palette: paletteIndex + 1 })),
);

describe("pickAnotherAgentAvatar", () => {
  it("should never show the current image again, even when every other one is taken", () => {
    const current = { shape: 2, palette: 3 };
    const others = everyAvatar.filter(avatar => key(avatar) !== key(current));

    for (const random of [first, () => 0.5, () => 0.999]) {
      expect(pickAnotherAgentAvatar(others, [current], current, random)).not.toEqual(current);
    }
  });

  it("should move on to images not shown yet while free ones are left", () => {
    const shown = [
      { shape: 1, palette: 1 },
      { shape: 2, palette: 1 },
    ];

    for (const random of [first, () => 0.5, () => 0.999]) {
      expect(shown.map(key)).not.toContain(
        key(pickAnotherAgentAvatar([], shown, shown[1], random)),
      );
    }
  });

  it("should go back to a free image already shown rather than one another agent uses", () => {
    const a = { shape: 2, palette: 3 };
    const b = { shape: 4, palette: 5 };
    const taken = everyAvatar.filter(avatar => key(avatar) !== key(a) && key(avatar) !== key(b));

    expect(pickAnotherAgentAvatar(taken, [a], a, first)).toEqual(b);
    for (const random of [first, () => 0.5, () => 0.999]) {
      expect(pickAnotherAgentAvatar(taken, [a, b], b, random)).toEqual(a);
    }
  });
});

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
