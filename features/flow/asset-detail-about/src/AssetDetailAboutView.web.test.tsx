import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssetDetailAboutView } from "./AssetDetailAboutView";
import { VIEW_PROPS, createViewHandlers } from "./testing/viewFixtures";

function renderView(overrides: Partial<React.ComponentProps<typeof AssetDetailAboutView>> = {}) {
  const handlers = createViewHandlers();
  render(<AssetDetailAboutView {...VIEW_PROPS} {...handlers} {...overrides} />);
  return handlers;
}

describe("AssetDetailAboutView (Web)", () => {
  it("renders the description, the toggle and the links", () => {
    renderView();

    expect(screen.getByText(/Bitcoin is a currency\./)).toBeVisible();
    expect(screen.getByText("Show more")).toBeVisible();
    expect(screen.getByText("Website")).toBeVisible();
    expect(screen.getByText("White paper")).toBeVisible();
  });

  it("renders the toggle inside the description paragraph", () => {
    renderView();

    expect(screen.getByText("Show more").closest("p")).toHaveTextContent("Bitcoin is a currency.");
  });

  it("renders no toggle when the description fits", () => {
    renderView({ toggleLabel: undefined });

    expect(screen.queryByText("Show more")).not.toBeInTheDocument();
  });

  it("renders only the links for an asset without description", () => {
    renderView({ description: undefined, toggleLabel: undefined });

    expect(screen.queryByText(/Bitcoin is a currency/)).not.toBeInTheDocument();
    expect(screen.getByText("Website")).toBeVisible();
  });

  it("renders nothing without description and links", () => {
    renderView({ description: undefined, toggleLabel: undefined, links: [] });

    expect(screen.queryByTestId("asset-detail-about")).not.toBeInTheDocument();
  });

  it("toggles the description", async () => {
    const { onToggleDescription } = renderView();

    await userEvent.click(screen.getByText("Show more"));

    expect(onToggleDescription).toHaveBeenCalledTimes(1);
  });

  it("opens the clicked link", async () => {
    const { onOpenLink } = renderView();

    await userEvent.click(screen.getByText("White paper"));

    expect(onOpenLink).toHaveBeenCalledWith("whitepaper", "https://bitcoin.org/bitcoin.pdf");
  });
});
