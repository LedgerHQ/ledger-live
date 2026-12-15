import { act, renderHook } from "@testing-library/react";
import { useGetMarketAssetAboutQuery } from "@domain/api-market-asset-about";
import { mockMarketAssetAbout } from "@domain/entity-market-asset-about/schema.mock";
import type { PartialFeatures } from "@shared/feature-flags";
import { createTestWrapper } from "./testing/createTestWrapper";
import { useAssetDetailAboutViewModel } from "./useAssetDetailAboutViewModel";

const mockOpenLink = jest.fn();

jest.mock("@shared/linking", () => ({ useOpenLink: () => mockOpenLink }));
jest.mock("@domain/api-market-asset-about", () => ({ useGetMarketAssetAboutQuery: jest.fn() }));

const mockQuery = jest.mocked(useGetMarketAssetAboutQuery);

const ENABLED: PartialFeatures = { assetNews: { enabled: true } };
const LONG_DESCRIPTION = "word ".repeat(100).trim();

function mockAbout(data: ReturnType<typeof mockMarketAssetAbout> | null | undefined) {
  mockQuery.mockReturnValue({ currentData: data } as unknown as ReturnType<typeof mockQuery>);
}

function renderViewModel(
  flags: PartialFeatures = ENABLED,
  props: { ledgerId?: string } = { ledgerId: "bitcoin" },
) {
  return renderHook(() => useAssetDetailAboutViewModel(props), {
    wrapper: createTestWrapper(flags),
  });
}

function renderWithProps(initialProps: { ledgerId?: string }) {
  return renderHook(props => useAssetDetailAboutViewModel(props), {
    initialProps,
    wrapper: createTestWrapper(ENABLED),
  });
}

describe("useAssetDetailAboutViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAbout(mockMarketAssetAbout());
  });

  it("returns the whole description and no toggle when it is short", () => {
    const { result } = renderViewModel();

    expect(result.current.description).toBe(mockMarketAssetAbout().description);
    expect(result.current.toggleLabel).toBeUndefined();
  });

  it("lists the links with their label", () => {
    const { result } = renderViewModel();

    expect(result.current.links.map(link => link.label)).toEqual([
      "assetDetailAbout.links.website",
      "assetDetailAbout.links.twitter",
      "assetDetailAbout.links.whitepaper",
    ]);
  });

  it("truncates a long description and offers to show more", () => {
    mockAbout(mockMarketAssetAbout({ description: LONG_DESCRIPTION }));

    const { result } = renderViewModel();

    expect(result.current.description?.endsWith("…")).toBe(true);
    expect(result.current.toggleLabel).toBe("assetDetailAbout.showMore");
  });

  it("shows the whole description, then truncates it again, when toggled", () => {
    mockAbout(mockMarketAssetAbout({ description: LONG_DESCRIPTION }));
    const { result } = renderViewModel();

    act(() => result.current.onToggleDescription());
    expect(result.current.description).toBe(LONG_DESCRIPTION);
    expect(result.current.toggleLabel).toBe("assetDetailAbout.showLess");

    act(() => result.current.onToggleDescription());
    expect(result.current.description?.endsWith("…")).toBe(true);
  });

  it("returns no description for an asset with links only", () => {
    mockAbout(mockMarketAssetAbout({ description: undefined }));

    const { result } = renderViewModel();

    expect(result.current.description).toBeUndefined();
    expect(result.current.links).toHaveLength(3);
  });

  it("returns nothing when the asset has no information", () => {
    mockAbout(null);

    const { result } = renderViewModel();

    expect(result.current.description).toBeUndefined();
    expect(result.current.links).toEqual([]);
  });

  it("returns nothing while the about is loading", () => {
    mockQuery.mockReturnValue({ currentData: undefined, isLoading: true } as unknown as ReturnType<
      typeof mockQuery
    >);

    const { result } = renderViewModel();

    expect(result.current.description).toBeUndefined();
    expect(result.current.links).toEqual([]);
  });

  it("returns nothing when the query fails", () => {
    mockQuery.mockReturnValue({
      currentData: undefined,
      isError: true,
      error: { status: 500, data: "boom" },
    } as unknown as ReturnType<typeof mockQuery>);

    const { result } = renderViewModel();

    expect(result.current.description).toBeUndefined();
    expect(result.current.toggleLabel).toBeUndefined();
    expect(result.current.links).toEqual([]);
  });

  describe("when the asset or the query state changes", () => {
    it("shows nothing for the new asset until its own data is there", () => {
      const { result, rerender } = renderWithProps({ ledgerId: "bitcoin" });
      expect(result.current.links).not.toEqual([]);

      mockQuery.mockReturnValue({
        currentData: undefined,
        isLoading: true,
      } as unknown as ReturnType<typeof mockQuery>);
      rerender({ ledgerId: "ethereum" });

      expect(mockQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ ledgerId: "ethereum" }),
        { skip: false },
      );
      expect(result.current.description).toBeUndefined();
      expect(result.current.links).toEqual([]);
    });

    it("shows the preview of the next asset after expanding the previous one", () => {
      mockAbout(mockMarketAssetAbout({ description: LONG_DESCRIPTION }));
      const { result, rerender } = renderWithProps({ ledgerId: "bitcoin" });
      act(() => result.current.onToggleDescription());
      expect(result.current.toggleLabel).toBe("assetDetailAbout.showLess");

      rerender({ ledgerId: "ethereum" });

      expect(result.current.toggleLabel).toBe("assetDetailAbout.showMore");
      expect(result.current.description).not.toBe(LONG_DESCRIPTION);
    });

    it("collapses an asset that was expanded before switching away and back", () => {
      mockAbout(mockMarketAssetAbout({ description: LONG_DESCRIPTION }));
      const { result, rerender } = renderWithProps({ ledgerId: "bitcoin" });
      act(() => result.current.onToggleDescription());

      rerender({ ledgerId: "ethereum" });
      rerender({ ledgerId: "bitcoin" });

      expect(result.current.toggleLabel).toBe("assetDetailAbout.showMore");
    });

    it("shows nothing once the ledger id is removed, whatever the query still holds", () => {
      const { result, rerender } = renderWithProps({ ledgerId: "bitcoin" });
      expect(result.current.links).not.toEqual([]);

      rerender({});

      expect(result.current.description).toBeUndefined();
      expect(result.current.links).toEqual([]);
    });

    it("shows nothing when a refetch fails after a successful response", () => {
      const { result, rerender } = renderWithProps({ ledgerId: "bitcoin" });
      expect(result.current.links).not.toEqual([]);

      mockQuery.mockReturnValue({
        currentData: mockMarketAssetAbout(),
        isError: true,
      } as unknown as ReturnType<typeof mockQuery>);
      rerender({ ledgerId: "bitcoin" });

      expect(result.current.description).toBeUndefined();
      expect(result.current.links).toEqual([]);
    });
  });

  it("skips the query and returns nothing when the flag is off", () => {
    const { result } = renderViewModel({});

    expect(mockQuery).toHaveBeenCalledWith(expect.anything(), { skip: true });
    expect(result.current.links).toEqual([]);
  });

  it("skips the query without a ledger id", () => {
    renderViewModel(ENABLED, {});

    expect(mockQuery).toHaveBeenCalledWith(expect.anything(), { skip: true });
  });

  it("opens a link through the linking provider", () => {
    const { result } = renderViewModel();

    result.current.onOpenLink("https://bitcoin.org");

    expect(mockOpenLink).toHaveBeenCalledWith("https://bitcoin.org");
  });
});
