import { GLOW_FADE_MS } from "../glowParams";
import { GlowFade, GlowState } from "./glowState";

describe("GlowFade", () => {
  it("should jump to the first target at once", () => {
    const fade = new GlowFade();

    fade.setTarget(1, 0, false);

    expect(fade.value).toBe(1);
    expect(fade.stepAndTellIfStillFading(0)).toBe(false);
  });

  it("should wait for its start time, then move in a straight line", () => {
    const fade = new GlowFade();
    fade.setTarget(0, 0, false);

    fade.setTarget(1, 500, false);
    expect(fade.stepAndTellIfStillFading(100)).toBe(true);
    expect(fade.value).toBe(0);

    fade.stepAndTellIfStillFading(500 + GLOW_FADE_MS / 2);
    expect(fade.value).toBe(0.5);

    fade.stepAndTellIfStillFading(500 + GLOW_FADE_MS);
    expect(fade.value).toBe(1);
    expect(fade.stepAndTellIfStillFading(500 + GLOW_FADE_MS + 1)).toBe(false);
  });

  it("should go back from where it is when the target changes in the middle of a fade", () => {
    const fade = new GlowFade();
    fade.setTarget(0, 0, false);
    fade.setTarget(1, 0, false);
    fade.stepAndTellIfStillFading(GLOW_FADE_MS / 2);

    fade.setTarget(0, GLOW_FADE_MS / 2, false);

    expect(fade.value).toBe(0.5);
    fade.stepAndTellIfStillFading(GLOW_FADE_MS / 2 + GLOW_FADE_MS / 2);
    expect(fade.value).toBe(0.25);
  });

  it("should not restart when the same target comes again", () => {
    const fade = new GlowFade();
    fade.setTarget(0, 0, false);
    fade.setTarget(1, 0, false);
    fade.stepAndTellIfStillFading(GLOW_FADE_MS / 2);

    fade.setTarget(1, GLOW_FADE_MS / 2, false);
    fade.stepAndTellIfStillFading(GLOW_FADE_MS);

    expect(fade.value).toBe(1);
  });

  it("should jump to the target at once when the change is instant", () => {
    const fade = new GlowFade();
    fade.setTarget(0, 0, false);

    fade.setTarget(1, 1000, true);

    expect(fade.value).toBe(1);
    expect(fade.stepAndTellIfStillFading(0)).toBe(false);
  });
});

describe("GlowState clock", () => {
  it("should count the time between frames", () => {
    const state = new GlowState();

    state.advanceClock(1000, false);
    state.advanceClock(1050, false);

    expect(state.elapsedSeconds).toBeCloseTo(0.05);
  });

  it("should count at most 0.1 second for one frame, so a stalled tab does not make a jump", () => {
    const state = new GlowState();

    state.advanceClock(1000, false);
    state.advanceClock(60_000, false);

    expect(state.elapsedSeconds).toBeCloseTo(0.1);
  });

  it("should not count the time after the engine stopped", () => {
    const state = new GlowState();
    state.advanceClock(1000, false);

    state.forgetLastFrame();
    state.advanceClock(60_000, false);

    expect(state.elapsedSeconds).toBe(0);
  });

  it("should stand still with reduce motion", () => {
    const state = new GlowState();

    state.advanceClock(1000, true);
    state.advanceClock(1050, true);

    expect(state.elapsedSeconds).toBe(0);
  });
});
