import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { AssetDetailAboutView } from "./AssetDetailAboutView";

const PROPS = {
  title: "About",
  description: "Bitcoin is a currency. ",
  toggleLabel: "Show more",
  links: [
    { id: "website", label: "Website", url: "https://bitcoin.org" },
    { id: "whitepaper", label: "White paper", url: "https://bitcoin.org/bitcoin.pdf" },
  ],
} as const;

function renderView(overrides: Partial<React.ComponentProps<typeof AssetDetailAboutView>> = {}) {
  const handlers = { onToggleDescription: jest.fn(), onOpenLink: jest.fn() };
  render(<AssetDetailAboutView {...PROPS} {...handlers} {...overrides} />);
  return handlers;
}

describe("AssetDetailAboutView (Native)", () => {
  it("renders the description, the toggle and the links", () => {
    renderView();

    expect(screen.getByText(/Bitcoin is a currency\./)).toBeOnTheScreen();
    expect(screen.getByText("Show more")).toBeOnTheScreen();
    expect(screen.getByText("Website")).toBeOnTheScreen();
  });

  it("renders no toggle when the description fits", () => {
    renderView({ toggleLabel: undefined });

    expect(screen.queryByText("Show more")).not.toBeOnTheScreen();
  });

  it("renders nothing without description and links", () => {
    renderView({ description: undefined, toggleLabel: undefined, links: [] });

    expect(screen.queryByTestId("asset-detail-about")).not.toBeOnTheScreen();
  });

  it("toggles the description", async () => {
    const { onToggleDescription } = renderView();

    await userEvent.setup().press(screen.getByText("Show more"));

    expect(onToggleDescription).toHaveBeenCalledTimes(1);
  });

  it("opens the pressed link", async () => {
    const { onOpenLink } = renderView();

    await userEvent.setup().press(screen.getByText("White paper"));

    expect(onOpenLink).toHaveBeenCalledWith("https://bitcoin.org/bitcoin.pdf");
  });
});
