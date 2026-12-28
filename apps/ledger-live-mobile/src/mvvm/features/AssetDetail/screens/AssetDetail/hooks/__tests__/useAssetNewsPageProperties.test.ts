import { act, renderHook } from "@testing-library/react-native";
import { useFeature } from "@features/platform-feature-flags";
import { useAssetNewsPageProperties } from "../useAssetNewsPageProperties";

jest.mock("@features/platform-feature-flags", () => ({ useFeature: jest.fn() }));

const mockUseFeature = jest.mocked(useFeature);

type Params = Parameters<typeof useAssetNewsPageProperties>[0];
type Result = ReturnType<typeof useAssetNewsPageProperties>;

const BITCOIN: Params = {
  assetKey: "bitcoin",
  marketId: "bitcoin",
  ledgerId: "bitcoin",
  isMarketLoading: false,
};

function render(initialProps: Params = BITCOIN) {
  return renderHook((props: Params) => useAssetNewsPageProperties(props), { initialProps });
}

function reportContent(result: { current: Result }, newsCount = 3) {
  act(() => {
    result.current.onNewsContentChange({ isLoaded: true, newsCount });
    result.current.onAboutContentChange({ isLoaded: true, hasDescription: true, hasLinks: false });
  });
}

describe("useAssetNewsPageProperties", () => {
  beforeEach(() => {
    mockUseFeature.mockReturnValue({ enabled: true } as ReturnType<typeof useFeature>);
  });

  it("adds no property when the flag is off", () => {
    mockUseFeature.mockReturnValue({ enabled: false } as ReturnType<typeof useFeature>);

    const { result } = render();

    expect(result.current.pageProperties).toEqual({});
  });

  it("waits for both sections before giving the properties", () => {
    const { result } = render();
    expect(result.current.pageProperties).toBeUndefined();

    act(() => result.current.onNewsContentChange({ isLoaded: true, newsCount: 3 }));
    expect(result.current.pageProperties).toBeUndefined();

    act(() =>
      result.current.onAboutContentChange({
        isLoaded: true,
        hasDescription: true,
        hasLinks: false,
      }),
    );
    expect(result.current.pageProperties).toEqual({
      newsCount: 3,
      hasDescription: true,
      hasLinks: false,
    });
  });

  it("keeps waiting while a section is not loaded", () => {
    const { result } = render();

    act(() => {
      result.current.onNewsContentChange({ isLoaded: false, newsCount: 0 });
      result.current.onAboutContentChange({ isLoaded: true, hasDescription: true, hasLinks: true });
    });

    expect(result.current.pageProperties).toBeUndefined();
  });

  it("waits while the market data loads, even when both sections are loaded", () => {
    const { result } = render({ ...BITCOIN, isMarketLoading: true });

    reportContent(result);

    expect(result.current.pageProperties).toBeUndefined();
  });

  it("gives the properties once the market data is resolved", () => {
    const { result, rerender } = render({ ...BITCOIN, isMarketLoading: true });
    reportContent(result);

    rerender({ ...BITCOIN, isMarketLoading: false });

    expect(result.current.pageProperties).toEqual({
      newsCount: 3,
      hasDescription: true,
      hasLinks: false,
    });
  });

  it("reports no news and no about for an asset without market id nor ledger id", () => {
    const { result } = render({ assetKey: "market-only", isMarketLoading: false });

    expect(result.current.pageProperties).toEqual({
      newsCount: 0,
      hasDescription: false,
      hasLinks: false,
    });
  });

  it("works for an asset without key", () => {
    const { result } = render({ marketId: "bitcoin", ledgerId: "bitcoin", isMarketLoading: false });

    reportContent(result);

    expect(result.current.pageProperties).toEqual({
      newsCount: 3,
      hasDescription: true,
      hasLinks: false,
    });
  });

  describe("once the first properties are given", () => {
    it("keeps them when a section fails afterwards", () => {
      const { result } = render();
      reportContent(result);
      const first = result.current.pageProperties;

      act(() => {
        result.current.onNewsContentChange({ isLoaded: false, newsCount: 0 });
        result.current.onAboutContentChange({
          isLoaded: true,
          hasDescription: false,
          hasLinks: false,
        });
      });

      expect(result.current.pageProperties).toBe(first);
    });

    it("keeps them when the market data loads again", () => {
      const { result, rerender } = render();
      reportContent(result);
      const first = result.current.pageProperties;

      rerender({ ...BITCOIN, isMarketLoading: true });
      expect(result.current.pageProperties).toBe(first);

      rerender(BITCOIN);
      expect(result.current.pageProperties).toBe(first);
    });

    it("waits for the sections of the next asset instead of reusing the previous reports", () => {
      const { result, rerender } = render();
      reportContent(result, 3);

      rerender({
        assetKey: "ethereum",
        marketId: "ethereum",
        ledgerId: "ethereum",
        isMarketLoading: false,
      });
      expect(result.current.pageProperties).toBeUndefined();

      reportContent(result, 7);
      expect(result.current.pageProperties).toEqual({
        newsCount: 7,
        hasDescription: true,
        hasLinks: false,
      });
    });
  });
});
