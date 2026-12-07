import { act, renderHook } from "@tests/test-renderer";
import { Alert } from "react-native";
import { setHideBalance, setMevProtection } from "@domain/entity-settings-security";
import { useMobileDebugResetActions } from "./useMobileDebugResetActions";

describe("useMobileDebugResetActions", () => {
  it("restores the security values with the other settings once confirmed", () => {
    jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
      buttons?.find(button => button.style === "destructive")?.onPress?.();
    });
    const { result, store } = renderHook(() => useMobileDebugResetActions());
    store.dispatch(setHideBalance(true));
    store.dispatch(setMevProtection(false));

    act(() => result.current.restoreSettings());

    expect(store.getState().settingsSecurity).toMatchObject({
      hideBalance: false,
      mevProtection: true,
    });
  });
});
