import { act, renderHook } from "@tests/test-renderer";
import type { StateTree } from "@features/flow-settings-debug/native";
import { useApplicationStateAdapter } from "./useApplicationStateAdapter";

describe("useApplicationStateAdapter", () => {
  it("applies the security values of the edited state", () => {
    const { result, store } = renderHook(() => useApplicationStateAdapter());
    const edited = {
      ...store.getState(),
      settingsSecurity: { hideBalance: true, mevProtection: false, autoLockTimeout: 10 },
    };

    act(() => result.current.onConfirm(edited as unknown as StateTree));

    expect(store.getState().settingsSecurity).toMatchObject({
      hideBalance: true,
      mevProtection: false,
    });
  });

  it("applies the notification values of the edited state", () => {
    const { result, store } = renderHook(() => useApplicationStateAdapter());
    const edited = {
      ...store.getState(),
      settingsNotifications: {
        ...store.getState().settingsNotifications,
        areNotificationsAllowed: false,
        topGainersLosers: false,
      },
    };

    act(() => result.current.onConfirm(edited as unknown as StateTree));

    expect(store.getState().settingsNotifications).toMatchObject({
      areNotificationsAllowed: false,
      topGainersLosers: false,
    });
  });

  it("applies the asset management values of the edited state", () => {
    const { result, store } = renderHook(() => useApplicationStateAdapter());
    const edited = {
      ...store.getState(),
      settingsAssetManagement: {
        ...store.getState().settingsAssetManagement,
        hideEmptyTokenAccounts: true,
        blacklistedTokenIds: ["token/a"],
      },
    };

    act(() => result.current.onConfirm(edited as unknown as StateTree));

    expect(store.getState().settingsAssetManagement).toMatchObject({
      hideEmptyTokenAccounts: true,
      blacklistedTokenIds: ["token/a"],
    });
  });

  it("keeps the other values when the edited state has no such slice", () => {
    const { result, store } = renderHook(() => useApplicationStateAdapter());
    const { settingsSecurity: _omitted, ...withoutSecurity } = store.getState();

    act(() => result.current.onConfirm(withoutSecurity as unknown as StateTree));

    expect(store.getState().settingsSecurity).toMatchObject({ hideBalance: false });
  });
});
