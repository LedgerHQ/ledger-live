import React from "react";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Easing, ReduceMotion, withTiming } from "react-native-reanimated";
import { AGENT_MARK_MOTIONS } from "../display/agentMarkMotion";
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

  it("should start with every circle at nothing, and without turning the mark, when animated", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} animated />);

    const mark = screen.getByTestId("agent-intent-avatar");
    expect(JSON.stringify(mark.props.style)).not.toContain("rotate");
    const hidden = mark.findAll(
      node =>
        typeof node.type === "string" &&
        JSON.stringify(StyleSheet.flatten(node.props.style)?.transform) === '[{"scale":0}]',
    );
    expect(hidden).toHaveLength(11);
  });

  it("should run the whole motion of its shape at a steady pace, even when Reduce Motion was on at app start", () => {
    jest.mocked(withTiming).mockClear();
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} animated />);

    const { durationMs } = AGENT_MARK_MOTIONS[1];
    expect(jest.mocked(withTiming).mock.calls).toEqual([
      [
        durationMs,
        expect.objectContaining({
          duration: durationMs,
          easing: Easing.linear,
          reduceMotion: ReduceMotion.Never,
        }),
      ],
    ]);
  });

  it("should draw the liquid between the circles under them, in their colours and one between", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} animated />);

    const [first] = screen.getByTestId("agent-intent-avatar").children;
    expect(typeof first === "string" ? first : first.props.testID).toBe(
      "agent-intent-avatar-liquid",
    );
    const fills = screen
      .getByTestId("agent-intent-avatar-liquid")
      .findAll(node => String(node.type) === "Path")
      .map(path => path.props.fill);
    expect(fills).toEqual(["#86D177", "rgb(171, 223, 160)", "#CFEDC9"]);
  });

  it("should draw the still mark without any motion when not animated", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} />);

    expect(screen.queryByTestId("agent-intent-avatar-liquid")).toBeNull();
  });

  it("should replay the appearance when the big image is tapped", async () => {
    await renderHero("Replay Savings bot avatar animation");
    const replay = screen.getByTestId("agent-intent-avatar-replay");
    expect(replay.props.accessibilityRole).toBe("button");
    expect(replay.props.accessibilityLabel).toBe("Replay Savings bot avatar animation");
    const before = screen.getByTestId("agent-intent-avatar");
    expect(screen.getByTestId("agent-intent-avatar-liquid")).toBeOnTheScreen();

    fireEvent.press(replay);

    expect(screen.getByTestId("agent-intent-avatar")).not.toBe(before);
  });

  it("should show the big image still, with nothing to tap, when the system reduces motion", async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(true);
    await renderHero();

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
    expect(screen.queryByTestId("agent-intent-avatar-liquid")).toBeNull();
  });

  it("should fade the big image as one layer, so its overlapping circles don't show through", async () => {
    await renderHero();

    expect(screen.getByTestId("agent-intent-hero-image")).toHaveProp(
      "needsOffscreenAlphaCompositing",
      true,
    );
  });

  it("should keep the place of the big image empty until the system says whether to reduce motion", async () => {
    render(<AgentHeroAvatar avatar={{ shape: 2, palette: 1 }} size={96} replayLabel="Replay" />);

    expect(screen.queryByTestId("agent-intent-avatar")).toBeNull();
    expect(screen.getByTestId("agent-intent-hero-image")).toHaveStyle({
      width: 96,
      height: 96,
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
