import React from "react";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ReduceMotion, withDelay, withTiming } from "react-native-reanimated";
import { AGENT_MARK_SHAPES } from "../display/agentMarkDesign";
import { circleAppearDelayMs } from "../display/agentMarkMotion";
import { AgentAvatar, AgentHeroAvatar } from "./AgentAvatar";

type RenderedChild = ReturnType<typeof screen.getByTestId> | string;

async function renderHero(replayLabel = "Replay") {
  const view = render(
    <AgentHeroAvatar avatar={{ shape: 2, palette: 1 }} size={96} replayLabel={replayLabel} />,
  );
  await act(async () => {});
  return view;
}

describe("AgentAvatar (Native)", () => {
  it("should draw every circle of the agent mark", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={48} />);

    expect(screen.getByTestId("agent-intent-avatar").children).toHaveLength(11);
  });

  it("should colour the highlighted circles with the palette", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={48} />);

    const colours = screen
      .getByTestId("agent-intent-avatar")
      .children.map((circle: RenderedChild) =>
        typeof circle === "string" ? circle : circle.props.style.backgroundColor,
      );
    expect(new Set(colours)).toEqual(new Set(["#CFEDC9", "#86D177"]));
  });

  it("should show a placeholder for an agent without a mark", () => {
    render(<AgentAvatar avatar={undefined} size={48} />);

    expect(screen.getByTestId("agent-intent-avatar-placeholder")).toBeVisible();
  });

  it("should start the mark turned back and its circles at nothing when animated", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} animated />);

    const mark = screen.getByTestId("agent-intent-avatar");
    expect(StyleSheet.flatten(mark.props.style)).toMatchObject({
      transform: [{ rotate: "-360deg" }],
    });
    expect(mark.children).toHaveLength(11);
    const hidden = mark.findAll(
      node =>
        typeof node.type === "string" &&
        StyleSheet.flatten(node.props.style)?.opacity === 0 &&
        JSON.stringify(StyleSheet.flatten(node.props.style).transform) === '[{"scale":0}]',
    );
    expect(hidden).toHaveLength(11);
  });

  it("should pop each circle in after the web app's delay for its place", () => {
    jest.mocked(withDelay).mockClear();
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} animated />);

    expect(jest.mocked(withDelay).mock.calls.map(([delayMs]) => delayMs)).toEqual(
      AGENT_MARK_SHAPES[1].map(([x, y]) => circleAppearDelayMs(x, y)),
    );
  });

  it("should play the whole motion when Reduce Motion was on at app start but is off now", () => {
    jest.mocked(withDelay).mockClear();
    jest.mocked(withTiming).mockClear();
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} animated />);

    const applied = [
      ...jest.mocked(withDelay).mock.calls.map(([, , reduceMotion]) => reduceMotion),
      ...jest.mocked(withTiming).mock.calls.map(([, config]) => config?.reduceMotion),
    ];
    expect(new Set(applied)).toEqual(new Set([ReduceMotion.Never]));
  });

  it("should draw the still mark without any motion when not animated", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} />);

    expect(JSON.stringify(screen.getByTestId("agent-intent-avatar").props.style)).not.toContain(
      "rotate",
    );
  });

  it("should replay the appearance when the big image is tapped", async () => {
    await renderHero("Replay Savings bot avatar animation");
    const replay = screen.getByTestId("agent-intent-avatar-replay");
    expect(replay.props.accessibilityRole).toBe("button");
    expect(replay.props.accessibilityLabel).toBe("Replay Savings bot avatar animation");
    const before = screen.getByTestId("agent-intent-avatar");
    expect(StyleSheet.flatten(before.props.style)).toMatchObject({
      transform: [{ rotate: "-360deg" }],
    });

    fireEvent.press(replay);

    expect(screen.getByTestId("agent-intent-avatar")).not.toBe(before);
  });

  it("should show the big image still, with nothing to tap, when the system reduces motion", async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(true);
    await renderHero();

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
    expect(JSON.stringify(screen.getByTestId("agent-intent-avatar").props.style)).not.toContain(
      "rotate",
    );
  });

  it("should fade the big image as one layer, so its overlapping circles don't show through", async () => {
    await renderHero();

    expect(screen.getByTestId("agent-intent-hero-image")).toHaveProp(
      "needsOffscreenAlphaCompositing",
      true,
    );
  });

  it("should hold every circle of the turning big image in the layer it fades in", async () => {
    await renderHero();

    const { width, height, padding, margin } = StyleSheet.flatten(
      screen.getByTestId("agent-intent-hero-image").props.style,
    );
    const circleReaches = AGENT_MARK_SHAPES.flat().map(
      ([x, y]) => (Math.hypot(x - 24, y - 24) + 8) * (96 / 48),
    );
    expect(width / 2).toBeGreaterThan(Math.max(...circleReaches));
    expect(height).toBe(width);
    expect(width - 2 * padding).toBe(96);
    expect(margin).toBe(-padding);
  });

  it("should keep the place of the big image empty until the system says whether to reduce motion", async () => {
    render(<AgentHeroAvatar avatar={{ shape: 2, palette: 1 }} size={96} replayLabel="Replay" />);

    expect(screen.queryByTestId("agent-intent-avatar")).toBeNull();
    expect(screen.getByTestId("agent-intent-hero-image")).toHaveStyle({
      width: 128,
      height: 128,
      margin: -16,
    });

    await act(async () => {});

    expect(screen.getByTestId("agent-intent-avatar")).toBeOnTheScreen();
  });

  it("should show the big image still when Reduce Motion was turned on since the last screen", async () => {
    const { unmount } = await renderHero();
    expect(screen.getByTestId("agent-intent-avatar-replay")).toBeOnTheScreen();
    unmount();

    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(true);
    await renderHero();

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
    expect(screen.getByTestId("agent-intent-avatar")).toBeOnTheScreen();
  });

  it("should stop offering the replay when Reduce Motion is turned on while the image shows", async () => {
    await renderHero();
    expect(screen.getByTestId("agent-intent-avatar-replay")).toBeOnTheScreen();
    const [, onChange] = jest.mocked(AccessibilityInfo.addEventListener).mock.calls.at(-1) ?? [];

    act(() => (onChange as unknown as (reduced: boolean) => void)(true));

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
  });

  it("should offer no replay before the agent has an image", async () => {
    render(<AgentHeroAvatar avatar={undefined} size={96} replayLabel="Replay" />);
    expect(screen.getByTestId("agent-intent-avatar-placeholder")).toBeVisible();

    await act(async () => {});

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
    expect(screen.getByTestId("agent-intent-avatar-placeholder")).toBeVisible();
  });
});
