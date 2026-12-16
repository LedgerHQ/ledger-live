import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { Text } from "react-native";
import { AgentHalftone, AgentHalftoneScrollView } from "./AgentHalftone";

function stopColours() {
  return screen.UNSAFE_root.findAll(node => node.props.stopOpacity !== undefined, {
    deep: true,
  }).map(stop => stop.props.stopColor);
}

describe("AgentHalftone (Native)", () => {
  it("should tint the halftone with the palette of the agent", () => {
    render(<AgentHalftone avatar={{ shape: 2, palette: 2 }} />);

    expect(screen.getByTestId("agent-intent-halftone")).toBeOnTheScreen();
    expect(new Set(stopColours())).toEqual(new Set(["#DDB3FF"]));
  });

  it("should draw nothing for an agent without a mark", () => {
    render(<AgentHalftone avatar={undefined} />);

    expect(screen.queryByTestId("agent-intent-halftone")).toBeNull();
  });

  it("should scroll the halftone away with the page that starts under the header", () => {
    render(
      <AgentHalftoneScrollView avatar={{ shape: 2, palette: 2 }} headerHeight={56} testID="page">
        <Text>Page</Text>
      </AgentHalftoneScrollView>,
    );

    const page = screen.getByTestId("page");
    expect(within(page).getByTestId("agent-intent-halftone")).toBeOnTheScreen();
    expect(within(page).getByText("Page").parent).toHaveStyle({ marginTop: 56 });
  });

  it("should show the page background behind the header only while the content is under it", () => {
    render(
      <AgentHalftoneScrollView avatar={{ shape: 2, palette: 2 }} headerHeight={56} testID="page">
        <Text>Page</Text>
      </AgentHalftoneScrollView>,
    );
    const backdrop = screen.getByTestId("agent-intent-header-backdrop");
    expect(backdrop).toHaveStyle({ height: 56, opacity: 0 });

    fireEvent.scroll(screen.getByTestId("page"), {
      nativeEvent: { contentOffset: { x: 0, y: 120 } },
    });

    expect(backdrop).toHaveStyle({ opacity: 1 });

    fireEvent.scroll(screen.getByTestId("page"), {
      nativeEvent: { contentOffset: { x: 0, y: 0 } },
    });

    expect(backdrop).toHaveStyle({ opacity: 0 });
  });
});
