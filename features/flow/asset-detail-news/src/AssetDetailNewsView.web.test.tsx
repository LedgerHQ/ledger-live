import React from "react";
import { render, screen } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import userEvent from "@testing-library/user-event";
import { AssetDetailNewsView } from "./AssetDetailNewsView";

class ResizeObserverStub {
  observe = jest.fn();
  disconnect = jest.fn();
}

beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
});

function renderView(ui: React.ReactElement) {
  return render(ui, { wrapper: I18nTestProvider });
}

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

describe("AssetDetailNewsView (Web)", () => {
  it("renders the title and a card per news", () => {
    renderView(
      <AssetDetailNewsView
        title="News"
        cards={CARDS}
        onOpenNews={jest.fn()}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    expect(screen.getByText("News")).toBeVisible();
    expect(screen.getAllByTestId("asset-detail-news-card")).toHaveLength(2);
    expect(screen.getByText("The Block · 21h ago")).toBeVisible();
  });

  it("renders nothing without news", () => {
    renderView(
      <AssetDetailNewsView
        title="News"
        cards={[]}
        onOpenNews={jest.fn()}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    expect(screen.queryByTestId("asset-detail-news")).not.toBeInTheDocument();
  });

  it("opens the clicked news", async () => {
    const onOpenNews = jest.fn();
    renderView(
      <AssetDetailNewsView
        title="News"
        cards={CARDS}
        onOpenNews={onOpenNews}
        onPreviousNews={jest.fn()}
        onNextNews={jest.fn()}
      />,
    );

    await userEvent.click(screen.getByText("Network upgrade scheduled"));

    expect(onOpenNews).toHaveBeenCalledWith("https://www.coindesk.com/", 2);
  });
});
