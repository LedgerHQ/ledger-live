import { act, renderHook } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useAssetDetailPerpsCtaViewModel } from "../useAssetDetailPerpsCtaViewModel";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

describe("useAssetDetailPerpsCtaViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should open the perps live app", () => {
    const { result } = renderHook(() => useAssetDetailPerpsCtaViewModel());

    act(() => result.current.onOpenPerps());

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Perps, {
      screen: ScreenName.PerpsTab,
    });
  });
});
