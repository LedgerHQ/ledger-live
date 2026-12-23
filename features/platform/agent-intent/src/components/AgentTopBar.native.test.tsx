import React from "react";
import { render, screen, within } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { makeMutable } from "react-native-reanimated";
import { AgentTopBarButton, AgentTopBarTitle } from "./AgentTopBar";

const AVATAR = { shape: 2, palette: 2 };

function renderTitle(scrolled: number) {
  render(
    <AgentTopBarTitle avatar={AVATAR} scrollY={makeMutable(scrolled)}>
      <Text>Rebalancer</Text>
    </AgentTopBarTitle>,
  );
  return screen.getByTestId("agent-intent-top-bar-mark", { includeHiddenElements: true });
}

const markImage = () =>
  screen.getByTestId("agent-intent-top-bar-mark-image", { includeHiddenElements: true });

describe("AgentTopBar (Native)", () => {
  it("should show only the title at rest", () => {
    const mark = renderTitle(0);

    expect(screen.getByText("Rebalancer")).toBeVisible();
    expect(screen.getByTestId("agent-intent-top-bar-title")).toHaveStyle({ opacity: 1 });
    expect(mark).toHaveStyle({ width: 0 });
    expect(markImage()).toHaveStyle({ opacity: 0 });
  });

  it("should put the agent's small mark beside the smaller title once collapsed", () => {
    const mark = renderTitle(120);

    expect(screen.getByTestId("agent-intent-top-bar-title")).toHaveStyle({
      opacity: 1,
      transform: [{ translateY: -6 }, { scale: 0.8 }],
    });
    expect(mark).toHaveStyle({ width: 28 });
    expect(markImage()).toHaveStyle({ opacity: 1 });
    expect(
      within(mark).getByTestId("agent-intent-avatar", { includeHiddenElements: true }),
    ).toHaveStyle({ width: 24, height: 24 });
    expect(screen.queryByTestId("agent-intent-avatar")).toBeNull();
  });

  it("should fade the mark in a layer that holds all of it, not in its narrower slot", () => {
    const slot = renderTitle(85);

    expect(StyleSheet.flatten(slot.props.style).width).toBeLessThan(24);
    expect(StyleSheet.flatten(slot.props.style).opacity).toBeUndefined();
    expect(markImage()).toHaveProp("needsOffscreenAlphaCompositing", true);
    expect(markImage()).toHaveStyle({ width: 24, height: 24 });
    expect(StyleSheet.flatten(markImage().props.style).opacity).toBeLessThan(1);
  });

  it("should fade the title and its mark as one layer on a page whose bar is empty at rest", () => {
    renderTitle(85);

    expect(screen.getByTestId("agent-intent-top-bar-title")).toHaveProp(
      "needsOffscreenAlphaCompositing",
      true,
    );
  });

  it("should lift a button with the title", () => {
    render(
      <AgentTopBarButton scrollY={makeMutable(120)}>
        <Text>Back</Text>
      </AgentTopBarButton>,
    );

    expect(screen.getByTestId("agent-intent-top-bar-button")).toHaveStyle({
      transform: [{ translateY: -6 }],
    });
  });
});
