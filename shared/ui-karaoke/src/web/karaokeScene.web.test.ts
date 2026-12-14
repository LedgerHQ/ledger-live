import {
  FIRST_KARAOKE_STEP,
  glowOfScene,
  nextKaraokeStep,
  shownIndexOf,
  toKaraokeScene,
} from "./karaokeScene";

describe("karaoke scene", () => {
  it("should walk through each phrase, then reach the final", () => {
    const second = nextKaraokeStep(FIRST_KARAOKE_STEP, 2);
    const final = nextKaraokeStep(second, 2);

    expect(second).toEqual({ kind: "phrase", index: 1 });
    expect(final).toEqual({ kind: "final" });
    expect(nextKaraokeStep(final, 2)).toBe(final);
  });

  it("should wait for the action on the last phrase only when there is one", () => {
    const last = { kind: "phrase", index: 1 } as const;

    expect(toKaraokeScene(last, 2, true)).toEqual({ kind: "waitingForAction", index: 1 });
    expect(toKaraokeScene(last, 2, false)).toEqual(last);
    expect(toKaraokeScene(FIRST_KARAOKE_STEP, 2, true)).toEqual(FIRST_KARAOKE_STEP);
  });

  it("should count the final as the index after the last phrase", () => {
    expect(shownIndexOf({ kind: "final" }, 3)).toBe(3);
    expect(shownIndexOf({ kind: "phrase", index: 1 }, 3)).toBe(1);
  });

  it("should keep the glow at the top while phrases show", () => {
    expect(glowOfScene({ kind: "phrase", index: 0 }, false)).toEqual({
      showTop: true,
      showBottom: false,
      delayMs: 0,
    });
  });

  it("should start fading the top glow, then bring the glow under the action", () => {
    const scene = { kind: "waitingForAction", index: 1 } as const;

    expect(glowOfScene(scene, false)).toEqual({
      showTop: false,
      showBottom: false,
      delayMs: 0,
    });
    expect(glowOfScene(scene, true)).toEqual({
      showTop: false,
      showBottom: true,
      delayMs: 0,
    });
  });

  it("should fade the top glow at once on the final, then bring the glow down like under an action", () => {
    expect(glowOfScene({ kind: "final" }, false)).toEqual({
      showTop: false,
      showBottom: false,
      delayMs: 0,
    });
    expect(glowOfScene({ kind: "final" }, true)).toEqual({
      showTop: false,
      showBottom: true,
      delayMs: 0,
    });
  });
});
