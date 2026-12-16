import React from "react";
import { render, screen } from "@testing-library/react";
import { ScrollEdgeGroup } from "./ScrollEdgeGroup";

describe("ScrollEdgeGroup", () => {
  it("owns the named hover group and the positioning of the arrows", () => {
    render(<ScrollEdgeGroup data-testid="group" className="w-full" />);

    expect(screen.getByTestId("group")).toHaveClass(
      "group/horizontal-scroll",
      "relative",
      "w-full",
    );
  });

  it("does not use the bare group class, which every card inside would react to", () => {
    render(<ScrollEdgeGroup data-testid="group" />);

    expect(screen.getByTestId("group").classList).not.toContain("group");
  });
});
