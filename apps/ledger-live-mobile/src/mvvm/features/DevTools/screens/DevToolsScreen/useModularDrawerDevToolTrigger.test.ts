import { Alert } from "react-native";
import { act, renderHook } from "@tests/test-renderer";
import { useModularDrawerDevToolTrigger } from "./useModularDrawerDevToolTrigger";

const mockOpenDrawer = jest.fn();

jest.mock("LLM/features/ModularDrawer/hooks/useModularDrawerController", () => ({
  useModularDrawerController: () => ({ openDrawer: mockOpenDrawer }),
}));

const elements = {
  assetsLeft: "undefined",
  assetsRight: "balance",
  networksLeft: "numberOfAccounts",
  networksRight: "undefined",
} as const;

type Controls = ReturnType<typeof useModularDrawerDevToolTrigger>["controls"];

const findToggle = (controls: Controls, id: string) => {
  const control = controls.find(candidate => candidate.id === id);
  if (control?.kind !== "toggle") throw new Error(`No toggle control ${id}`);
  return control;
};

describe("useModularDrawerDevToolTrigger", () => {
  beforeEach(() => jest.clearAllMocks());

  it("opens the drawer with account selection and the picked elements", () => {
    const { result } = renderHook(() => useModularDrawerDevToolTrigger());

    act(() => result.current.actions[0].run(elements));

    expect(mockOpenDrawer).toHaveBeenCalledWith({
      enableAccountSelection: true,
      onAccountSelected: expect.any(Function),
      flow: "debug_flow",
      source: "debug_source",
      assetsConfiguration: { leftElement: undefined, rightElement: "balance" },
      networksConfiguration: { leftElement: "numberOfAccounts", rightElement: undefined },
    });
  });

  it("alerts when an account is selected", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(jest.fn());
    const { result } = renderHook(() => useModularDrawerDevToolTrigger());
    act(() => result.current.actions[0].run(elements));

    mockOpenDrawer.mock.calls[0][0].onAccountSelected();

    expect(alert).toHaveBeenCalledWith("Account Selected", expect.any(String));
  });

  it("drops the selection callback and account selection when their toggles are off", () => {
    const { result } = renderHook(() => useModularDrawerDevToolTrigger());
    act(() => findToggle(result.current.controls, "account-selection").onChange(false));
    act(() => findToggle(result.current.controls, "selection-callback").onChange(false));

    act(() => result.current.actions[0].run(elements));

    expect(mockOpenDrawer).toHaveBeenCalledWith(
      expect.objectContaining({ enableAccountSelection: false, onAccountSelected: undefined }),
    );
  });
});
