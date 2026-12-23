import React from "react";
import { AccessibilityInfo } from "react-native";
import { act, render, screen, within } from "@testing-library/react-native";
import { cancelAnimation, makeMutable, withRepeat } from "react-native-reanimated";
import { Path } from "react-native-svg";
import type { DotFieldTones } from "../display/agentMarkDesign";
import { AgentDotField } from "./AgentDotField";

const TONES: DotFieldTones = ["#000000", "#FFFFFF"];

function dots({ scrolled = 0, isFocused = true, tones = TONES } = {}) {
  return <AgentDotField tones={tones} scrollY={makeMutable(scrolled)} isFocused={isFocused} />;
}

async function renderDots({
  reduceMotion = false,
  ...props
}: { reduceMotion?: boolean } & Parameters<typeof dots>[0] = {}) {
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(reduceMotion);
  render(dots(props));
  await act(async () => {});
}

const stills = () => screen.getAllByTestId("agent-intent-dot-field-still");
const drawAllStills = () => act(() => jest.advanceTimersByTime(1_000));

function thickestAndThinnest() {
  const paths = within(stills()[0])
    .UNSAFE_getAllByType(Path)
    .map(path => path.props)
    .sort((one, other) => other.strokeWidth - one.strokeWidth);
  return [paths[0].stroke, paths[paths.length - 1].stroke];
}

describe("AgentDotField (Native)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(withRepeat).mockClear();
    jest.mocked(cancelAnimation).mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should open with one still and move only once all of them are drawn", async () => {
    await renderDots();
    expect(stills()).toHaveLength(1);
    expect(withRepeat).not.toHaveBeenCalled();

    drawAllStills();

    expect(stills()).toHaveLength(8);
    expect(withRepeat).toHaveBeenCalledTimes(1);
  });

  it("should draw the thicker dots nearer the crest tone, also after the agent's image changes", async () => {
    await renderDots();
    expect(thickestAndThinnest()).toEqual(["rgb(230, 230, 230)", "rgb(0, 0, 0)"]);

    screen.rerender(dots({ tones: ["#FF0000", "#0000FF"] }));

    expect(thickestAndThinnest()).toEqual(["rgb(26, 0, 230)", "rgb(255, 0, 0)"]);
  });

  it("should stay on one still when the system reduces motion", async () => {
    await renderDots({ reduceMotion: true });
    drawAllStills();

    expect(stills()).toHaveLength(1);
    expect(withRepeat).not.toHaveBeenCalled();
  });

  it("should stop on the first still when motion is reduced while the dots move", async () => {
    const addEventListener = jest.mocked(AccessibilityInfo.addEventListener);
    addEventListener.mockClear();
    jest.mocked(withRepeat).mockReturnValueOnce(3.5);
    await renderDots();
    drawAllStills();

    const setReduceMotion = addEventListener.mock.calls[0][1] as unknown as (on: boolean) => void;
    act(() => setReduceMotion(true));
    screen.rerender(dots());

    expect(cancelAnimation).toHaveBeenCalledTimes(1);
    expect(stills()).toHaveLength(1);
    expect(stills()[0]).toHaveStyle({ opacity: 1 });
  });

  it("should stop while another screen covers the page and go on when it is back", async () => {
    await renderDots();
    drawAllStills();

    screen.rerender(dots({ isFocused: false }));
    expect(cancelAnimation).toHaveBeenCalledTimes(1);
    expect(withRepeat).toHaveBeenCalledTimes(1);

    screen.rerender(dots());
    expect(withRepeat).toHaveBeenCalledTimes(2);
  });

  it("should stop moving when the page closes", async () => {
    await renderDots();
    drawAllStills();
    expect(cancelAnimation).not.toHaveBeenCalled();

    screen.unmount();

    expect(cancelAnimation).toHaveBeenCalledTimes(1);
  });

  it("should fold the dots into a dimmed band as the page scrolls", async () => {
    await renderDots({ scrolled: 260 });

    expect(screen.getByTestId("agent-intent-dot-field-curtain")).toHaveStyle({
      transform: [{ translateY: -15 }, { scaleY: expect.closeTo(2.4) }],
    });
    expect(screen.getByTestId("agent-intent-dot-field-stills")).toHaveStyle({ opacity: 0.7 });
  });
});
