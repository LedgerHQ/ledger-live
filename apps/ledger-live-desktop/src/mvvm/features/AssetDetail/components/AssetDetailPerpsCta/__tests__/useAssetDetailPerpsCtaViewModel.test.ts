import { act, renderHook } from "tests/testSetup";
import { useAssetDetailPerpsCtaViewModel } from "../useAssetDetailPerpsCtaViewModel";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

describe("useAssetDetailPerpsCtaViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should open the perps live app", () => {
    const { result } = renderHook(() => useAssetDetailPerpsCtaViewModel());

    act(() => result.current.onOpenPerps());

    expect(mockNavigate).toHaveBeenCalledWith("/perps");
  });
});
