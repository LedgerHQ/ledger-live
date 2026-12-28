import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { AssetDetailNewsView } from "./AssetDetailNewsView";

const CARDS = [
  {
    url: "https://www.theblock.co/",
    title: "Spot ETF inflows hit a monthly high",
    source: "The Block",
    publishedAgo: "21h ago",
    imageUrl: "https://picsum.photos/seed/a/160/160",
  },
  {
    url: "https://www.coindesk.com/",
    title: "Network upgrade scheduled",
    source: "CoinDesk",
    publishedAgo: "1d ago",
  },
] as const;

describe("AssetDetailNewsView (Native)", () => {
  it("renders the title and a card per news", () => {
    render(
      <AssetDetailNewsView
        title="News"
        cards={CARDS}
        onOpenNews={jest.fn()}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    expect(screen.getByText("News")).toBeOnTheScreen();
    expect(screen.getAllByTestId("asset-detail-news-card")).toHaveLength(2);
    expect(screen.getByText("The Block · 21h ago")).toBeOnTheScreen();
  });

  it("renders nothing without news", () => {
    render(
      <AssetDetailNewsView
        title="News"
        cards={[]}
        onOpenNews={jest.fn()}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    expect(screen.queryByTestId("asset-detail-news")).not.toBeOnTheScreen();
  });

  it("opens the pressed news", async () => {
    const onOpenNews = jest.fn();
    render(
      <AssetDetailNewsView
        title="News"
        cards={CARDS}
        onOpenNews={onOpenNews}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    await userEvent.setup().press(screen.getByText("Network upgrade scheduled"));

    expect(onOpenNews).toHaveBeenCalledWith("https://www.coindesk.com/", 2);
  });

  it("lets the cards scroll edge to edge of the screen", () => {
    render(
      <AssetDetailNewsView
        title="News"
        cards={CARDS}
        onOpenNews={jest.fn()}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    expect(screen.getByTestId("asset-detail-news-cards")).toHaveStyle({ marginHorizontal: -16 });
  });
});
