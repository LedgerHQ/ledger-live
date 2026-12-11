import { renderHook } from "@tests/test-renderer";
import { useAdjustedSafeAreaInsets } from "LLM/hooks/useNavigationBarHeights";
import { WALLET_TAB_HEADER_HEIGHT } from "~/components/WalletTab/WalletTabNavigatorScrollManager";
import { useCardLandingScreenViewModel } from "./useCardLandingScreenViewModel";

jest.mock("LLM/hooks/useNavigationBarHeights", () => ({
  useAdjustedSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 })),
  useNavigationBarHeights: () => ({ bottomBarHeight: 0 }),
}));

describe("useCardLandingScreenViewModel", () => {
  it("adds adjusted safe area top to the header height when the experimental header is hidden", () => {
    jest.mocked(useAdjustedSafeAreaInsets).mockReturnValue({
      top: 44,
      bottom: 0,
      left: 0,
      right: 0,
    });

    const { result } = renderHook(() => useCardLandingScreenViewModel());

    expect(result.current.topInset).toBe(44 + WALLET_TAB_HEADER_HEIGHT);
  });

  it("uses only the header height when the experimental header is visible", () => {
    jest.mocked(useAdjustedSafeAreaInsets).mockReturnValue({
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    });

    const { result } = renderHook(() => useCardLandingScreenViewModel());

    expect(result.current.topInset).toBe(WALLET_TAB_HEADER_HEIGHT);
  });
});
