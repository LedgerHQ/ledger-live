import React from "react";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useReducedMotion, withDelay } from "react-native-reanimated";
import { AGENT_MARK_SHAPES } from "../display/agentMarkDesign";
import { circleAppearDelayMs } from "../display/agentMarkMotion";
import { AgentAvatar, AgentHeroAvatar } from "./AgentAvatar";

type RenderedChild = ReturnType<typeof screen.getByTestId> | string;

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

  it("should draw the still mark without any motion when not animated", () => {
    render(<AgentAvatar avatar={{ shape: 2, palette: 1 }} size={96} />);

    expect(JSON.stringify(screen.getByTestId("agent-intent-avatar").props.style)).not.toContain(
      "rotate",
    );
  });

  it("should replay the appearance when the big image is tapped", () => {
    render(
      <AgentHeroAvatar
        avatar={{ shape: 2, palette: 1 }}
        size={96}
        replayLabel="Replay Savings bot avatar animation"
      />,
    );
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

  it("should show the big image still, with nothing to tap, when the system reduces motion", () => {
    jest.mocked(useReducedMotion).mockReturnValueOnce(true);
    render(<AgentHeroAvatar avatar={{ shape: 2, palette: 1 }} size={96} replayLabel="Replay" />);

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
    expect(JSON.stringify(screen.getByTestId("agent-intent-avatar").props.style)).not.toContain(
      "rotate",
    );
  });

  it("should stop offering the replay when Reduce Motion is turned on while the image shows", () => {
    render(<AgentHeroAvatar avatar={{ shape: 2, palette: 1 }} size={96} replayLabel="Replay" />);
    expect(screen.getByTestId("agent-intent-avatar-replay")).toBeOnTheScreen();
    const [, onChange] = jest.mocked(AccessibilityInfo.addEventListener).mock.calls.at(-1) ?? [];

    act(() => (onChange as unknown as (reduced: boolean) => void)(true));

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
  });

  it("should offer no replay before the agent has an image", () => {
    render(<AgentHeroAvatar avatar={undefined} size={96} replayLabel="Replay" />);

    expect(screen.queryByTestId("agent-intent-avatar-replay")).toBeNull();
    expect(screen.getByTestId("agent-intent-avatar-placeholder")).toBeVisible();
  });
});
