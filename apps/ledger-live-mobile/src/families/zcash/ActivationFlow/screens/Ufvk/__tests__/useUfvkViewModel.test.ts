import { renderHook, act } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import { useUfvkViewModel, type UfvkProps } from "../useUfvkViewModel";

describe("useUfvkViewModel", () => {
  it("continues to the device step with the account id only", () => {
    const navigation = { navigate: jest.fn() };
    const props = {
      navigation,
      route: { params: { accountId: "acc-1" } },
    } as unknown as UfvkProps;
    const { result } = renderHook(() => useUfvkViewModel(props));

    act(() => result.current.onContinue());

    expect(navigation.navigate).toHaveBeenCalledWith(ScreenName.ZcashActivationDevice, {
      accountId: "acc-1",
    });
  });
});
