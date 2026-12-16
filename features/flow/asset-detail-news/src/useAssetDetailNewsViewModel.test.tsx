import React from "react";
import { act, renderHook } from "@testing-library/react";
import { useGetMarketAssetNewsQuery } from "@domain/api-market-asset-news";
import {
  mockMarketAssetNews,
  mockMarketAssetNewsItem,
} from "@domain/entity-market-asset-news/schema.mock";
import type { PartialFeatures } from "@shared/feature-flags";
import { createTestWrapper } from "./testing/createTestWrapper";
import { useAssetDetailNewsViewModel } from "./useAssetDetailNewsViewModel";

const mockOpenLink = jest.fn();

jest.mock("@shared/linking", () => ({ useOpenLink: () => mockOpenLink }));
jest.mock("@domain/api-market-asset-news", () => ({ useGetMarketAssetNewsQuery: jest.fn() }));

const mockQuery = jest.mocked(useGetMarketAssetNewsQuery);

const ENABLED: PartialFeatures = { assetNews: { enabled: true } };

function renderWithProps(initialProps: { marketId?: string }) {
  return renderHook(props => useAssetDetailNewsViewModel(props), {
    initialProps,
    wrapper: createTestWrapper(ENABLED),
  });
}

function renderViewModel(
  flags: PartialFeatures = ENABLED,
  props: { marketId?: string } = { marketId: "bitcoin" },
) {
  return renderHook(() => useAssetDetailNewsViewModel(props), {
    wrapper: createTestWrapper(flags),
  });
}

describe("useAssetDetailNewsViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery.mockReturnValue({ currentData: mockMarketAssetNews() } as unknown as ReturnType<
      typeof mockQuery
    >);
  });

  it("maps the news to cards, most recent first", () => {
    const { result } = renderViewModel();

    expect(result.current.cards.map(card => card.source)).toEqual([
      "The Block",
      "CoinDesk",
      "Cointelegraph",
    ]);
  });

  it("skips the query when the flag is off", () => {
    renderViewModel({});

    expect(mockQuery).toHaveBeenCalledWith(expect.anything(), { skip: true });
  });

  it("shows no card when the flag is off", () => {
    const { result } = renderViewModel({});

    expect(result.current.cards).toEqual([]);
  });

  it("skips the query without a market id", () => {
    renderViewModel(ENABLED, {});

    expect(mockQuery).toHaveBeenCalledWith(expect.anything(), { skip: true });
  });

  it("shows no card while the news are not loaded", () => {
    mockQuery.mockReturnValue({ currentData: undefined } as unknown as ReturnType<
      typeof mockQuery
    >);

    const { result } = renderViewModel();

    expect(result.current.cards).toEqual([]);
  });

  it("shows no card while the news are loading", () => {
    mockQuery.mockReturnValue({ currentData: undefined, isLoading: true } as unknown as ReturnType<
      typeof mockQuery
    >);

    const { result } = renderViewModel();

    expect(result.current.cards).toEqual([]);
  });

  it("shows no card when the endpoint is not deployed", () => {
    mockQuery.mockReturnValue({
      currentData: undefined,
      isError: true,
      error: { status: 404, data: "not found" },
    } as unknown as ReturnType<typeof mockQuery>);

    const { result } = renderViewModel();

    expect(result.current.cards).toEqual([]);
  });

  it("shows no card when the query fails", () => {
    mockQuery.mockReturnValue({
      currentData: undefined,
      isError: true,
      error: { status: "CUSTOM_ERROR", error: "schema rejected the response" },
    } as unknown as ReturnType<typeof mockQuery>);

    const { result } = renderViewModel();

    expect(result.current.cards).toEqual([]);
  });

  describe("when the asset or the query state changes", () => {
    it("shows no card for the new asset until its own news are there", () => {
      const { result, rerender } = renderWithProps({ marketId: "bitcoin" });
      expect(result.current.cards).not.toEqual([]);

      mockQuery.mockReturnValue({
        currentData: undefined,
        isLoading: true,
      } as unknown as ReturnType<typeof mockQuery>);
      rerender({ marketId: "ethereum" });

      expect(mockQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ marketId: "ethereum" }),
        { skip: false },
      );

      expect(result.current.cards).toEqual([]);
    });

    it("shows no card once the market id is removed, whatever the query still holds", () => {
      const { result, rerender } = renderWithProps({ marketId: "bitcoin" });
      expect(result.current.cards).not.toEqual([]);

      rerender({});

      expect(result.current.cards).toEqual([]);
    });

    it("shows no card when a refetch fails after a successful response", () => {
      const { result, rerender } = renderWithProps({ marketId: "bitcoin" });
      expect(result.current.cards).not.toEqual([]);

      mockQuery.mockReturnValue({
        currentData: mockMarketAssetNews(),
        isError: true,
      } as unknown as ReturnType<typeof mockQuery>);
      rerender({ marketId: "bitcoin" });

      expect(result.current.cards).toEqual([]);
    });
  });

  it("opens the news through the linking provider", () => {
    const { result } = renderViewModel();

    result.current.onOpenNews("https://www.theblock.co/");

    expect(mockOpenLink).toHaveBeenCalledWith("https://www.theblock.co/");
  });

  describe("age of the articles", () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: new Date("2026-01-01T12:00:00Z") });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("advances while the section stays open, without another response", () => {
      mockQuery.mockReturnValue({
        currentData: [mockMarketAssetNewsItem({ publishedAt: "2026-01-01T11:55:00Z" })],
      } as unknown as ReturnType<typeof mockQuery>);
      const { result } = renderWithProps({ marketId: "bitcoin" });
      expect(result.current.cards[0].publishedAgo).toBe("assetDetailNews.timeAgo.minutes");

      act(() => {
        jest.advanceTimersByTime(3 * 60 * 60_000);
      });

      expect(result.current.cards[0].publishedAgo).toBe("assetDetailNews.timeAgo.hours");
    });

    it("is not stuck at the mount time when the news arrive later", () => {
      mockQuery.mockReturnValue({ currentData: undefined } as unknown as ReturnType<
        typeof mockQuery
      >);
      const { result, rerender } = renderWithProps({ marketId: "bitcoin" });

      act(() => {
        jest.setSystemTime(new Date("2026-01-01T14:00:00Z"));
      });
      mockQuery.mockReturnValue({
        currentData: [mockMarketAssetNewsItem({ publishedAt: "2026-01-01T13:00:00Z" })],
      } as unknown as ReturnType<typeof mockQuery>);
      rerender({ marketId: "bitcoin" });

      expect(result.current.cards[0].publishedAgo).toBe("assetDetailNews.timeAgo.hours");
    });
  });
});
