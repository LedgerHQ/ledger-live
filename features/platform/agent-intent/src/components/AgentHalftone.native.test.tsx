import React from "react";
import { render, screen } from "@testing-library/react-native";
import { AgentHalftone } from "./AgentHalftone";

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
});
