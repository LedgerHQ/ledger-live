import React from "react";
import { AccessibilityInfo, StyleSheet, Text } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import type { AgentAvatar } from "../display/agentAvatar";
import { AGENT_MARK_MOTIONS } from "../display/agentMarkMotion";
import { RisingLine } from "./RisingLine";

const lines = (avatar: AgentAvatar | undefined) =>
  [0, 1, 2].map(line => (
    <RisingLine key={line} avatar={avatar} line={line}>
      <Text>{`Line ${line}`}</Text>
    </RisingLine>
  ));

const lineStyles = () =>
  screen
    .getAllByTestId("agent-intent-rising-line", { includeHiddenElements: true })
    .map(line => StyleSheet.flatten(line.props.style));

describe("RisingLine (Native)", () => {
  it("should bring the lines in one after another, the first at 45% of the image's motion", async () => {
    render(<>{lines({ shape: 2, palette: 1 })}</>);
    await act(async () => {});

    const first = AGENT_MARK_MOTIONS[1].durationMs * 0.45;
    expect(lineStyles()).toEqual(
      [first, first + 70, first + 140].map(animationDelay =>
        expect.objectContaining({
          animationDelay,
          animationDuration: 480,
          animationFillMode: "backwards",
        }),
      ),
    );
  });

  it("should not move again when the agent gets another image", async () => {
    const { rerender } = render(<>{lines({ shape: 2, palette: 1 })}</>);
    await act(async () => {});
    const before = lineStyles();

    rerender(<>{lines({ shape: 9, palette: 1 })}</>);

    expect(lineStyles()).toEqual(before);
  });

  it("should keep the lines hidden until the system says whether to reduce motion", async () => {
    render(<>{lines({ shape: 2, palette: 1 })}</>);

    expect(lineStyles()).toEqual([{ opacity: 0 }, { opacity: 0 }, { opacity: 0 }]);
    await act(async () => {});
    expect(screen.getByText("Line 0")).toBeVisible();
  });

  it("should show the lines at once when the system reduces motion", async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
    render(<>{lines({ shape: 2, palette: 1 })}</>);
    await act(async () => {});
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false);

    expect(lineStyles()).toEqual([{}, {}, {}]);
    expect(screen.getByText("Line 0")).toBeVisible();
  });
});
