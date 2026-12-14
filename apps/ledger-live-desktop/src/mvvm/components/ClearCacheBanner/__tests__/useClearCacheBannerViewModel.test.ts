import { act, renderHook } from "tests/testSetup";
import { INITIAL_STATE } from "~/renderer/reducers/settings";
import { useSoftReset } from "~/renderer/reset";
import { useClearCacheBannerViewModel } from "../useClearCacheBannerViewModel";

jest.mock("~/renderer/reset", () => ({
  ...jest.requireActual<object>("~/renderer/reset"),
  useSoftReset: jest.fn(),
}));

const softReset = jest.fn();

const renderViewModel = (showClearCacheBanner: boolean) =>
  renderHook(() => useClearCacheBannerViewModel(), {
    initialState: { settings: { ...INITIAL_STATE, showClearCacheBanner } },
  });

describe("useClearCacheBannerViewModel", () => {
  beforeEach(() => {
    softReset.mockReset().mockResolvedValue(undefined);
    jest.mocked(useSoftReset).mockReturnValue(softReset);
  });

  it("is hidden when no experimental setting asks for a cache clear", () => {
    const { result } = renderViewModel(false);

    expect(result.current.isVisible).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it("is visible when an experimental setting asks for a cache clear", () => {
    const { result } = renderViewModel(true);

    expect(result.current.isVisible).toBe(true);
  });

  it("exposes the localized copy", () => {
    const { result } = renderViewModel(true);

    expect(result.current.title).toBe("Clear the cache to apply your changes");
    expect(result.current.description).toBe(
      "You changed experimental settings. Clearing the cache reloads your accounts, which can take a moment.",
    );
    expect(result.current.ctaLabel).toBe("Clear cache");
  });

  it("clears the cache, hides the flag and stays visible while the app reloads", async () => {
    const { result, store } = renderViewModel(true);

    await act(() => result.current.onClearCache());

    expect(softReset).toHaveBeenCalledTimes(1);
    expect(store.getState().settings.showClearCacheBanner).toBe(false);
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isVisible).toBe(true);
  });

  it("stops loading and keeps the flag when clearing the cache fails", async () => {
    softReset.mockRejectedValue(new Error("clear cache failed"));
    const { result, store } = renderViewModel(true);

    await act(() => result.current.onClearCache());

    expect(result.current.isLoading).toBe(false);
    expect(store.getState().settings.showClearCacheBanner).toBe(true);
  });
});
