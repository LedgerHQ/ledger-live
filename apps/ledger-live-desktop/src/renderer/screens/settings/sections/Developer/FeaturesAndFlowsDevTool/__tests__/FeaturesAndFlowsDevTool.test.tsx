import React from "react";
import { render, screen } from "tests/testSetup";
import FeaturesAndFlowsDevTool from "..";
import { ReleaseToursDevToolContent } from "../ReleaseToursDevToolContent";

describe("FeaturesAndFlowsDevTool", () => {
  it("should show only its description when collapsed", () => {
    render(<FeaturesAndFlowsDevTool />);

    expect(screen.getByText("Developer tools for feature-related flows.")).toBeVisible();
    expect(screen.queryByText("Product Tour")).not.toBeInTheDocument();
    expect(screen.queryByText("Recover")).not.toBeInTheDocument();
  });

  it("should show the release tours then the Recover states when expanded, and hide them again", async () => {
    const { user } = render(<FeaturesAndFlowsDevTool />);

    await user.click(screen.getByRole("button", { name: "Show" }));

    const sectionTitles = ["Product Tour", "Q2 Tour", "Q3 Tour", "Recover"].map(title =>
      screen.getByText(title, { selector: "span.body-2-semi-bold" }),
    );
    sectionTitles.reduce((previous, next) => {
      expect(previous.compareDocumentPosition(next)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      return next;
    });

    await user.click(screen.getByRole("button", { name: "Hide" }));

    expect(screen.queryByText("Q2 Tour")).not.toBeInTheDocument();
    expect(screen.queryByText("Recover")).not.toBeInTheDocument();
  });
});

describe("ReleaseToursDevToolContent", () => {
  it("should show the product, Q2 and Q3 tours without the Recover states", () => {
    render(<ReleaseToursDevToolContent expanded />);

    expect(screen.getByRole("button", { name: "Open" })).toBeVisible();
    expect(screen.getByText("Q2 Tour")).toBeVisible();
    expect(screen.getByText("Q3 Tour")).toBeVisible();
    expect(screen.queryByText("Recover")).not.toBeInTheDocument();
  });

  it("should show no tour when collapsed", () => {
    render(<ReleaseToursDevToolContent expanded={false} />);

    expect(screen.queryByText("Q2 Tour")).not.toBeInTheDocument();
  });
});
