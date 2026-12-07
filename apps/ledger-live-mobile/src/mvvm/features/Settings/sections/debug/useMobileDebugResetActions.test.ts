import { act, renderHook } from "@tests/test-renderer";
import { Alert } from "react-native";
import {
  blacklistToken,
  setHideEmptyTokenAccounts,
} from "@domain/entity-settings-asset-management";
import { setNotifications } from "@domain/entity-settings-notifications";
import { setHideBalance, setMevProtection } from "@domain/entity-settings-security";
import { useMobileDebugResetActions } from "./useMobileDebugResetActions";

describe("useMobileDebugResetActions", () => {
  it("restores the values owned outside the legacy settings with the other settings once confirmed", () => {
    jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
      buttons?.find(button => button.style === "destructive")?.onPress?.();
    });
    const { result, store } = renderHook(() => useMobileDebugResetActions());
    store.dispatch(setHideBalance(true));
    store.dispatch(setMevProtection(false));
    store.dispatch(setHideEmptyTokenAccounts(true));
    store.dispatch(blacklistToken("token/a"));
    store.dispatch(setNotifications({ areNotificationsAllowed: false, largeMoverCategory: false }));

    act(() => result.current.restoreSettings());

    expect(store.getState().settingsSecurity).toMatchObject({
      hideBalance: false,
      mevProtection: true,
    });
    expect(store.getState().settingsAssetManagement).toMatchObject({
      hideEmptyTokenAccounts: false,
      blacklistedTokenIds: [],
    });
    expect(store.getState().settingsNotifications).toMatchObject({
      areNotificationsAllowed: true,
      largeMoverCategory: true,
    });
  });
});
