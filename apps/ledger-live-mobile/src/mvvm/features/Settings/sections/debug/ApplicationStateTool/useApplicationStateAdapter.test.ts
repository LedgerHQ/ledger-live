import Share from "react-native-share";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { mockAgentIntentIdentityState } from "@domain/entity-agent-intent-identity/slice.mock";
import type { StateTree } from "@features/flow-settings-debug/native";
import type { State } from "~/reducers/types";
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

  it("shows and exports the state without the Agent Intent identity", async () => {
    const record = mockAgentIntentIdentityRecord();
    const { result } = renderHook(() => useApplicationStateAdapter(), {
      overrideInitialState: state => ({
        ...state,
        agentIntentIdentity: mockAgentIntentIdentityState({ records: { production: record } }),
      }),
    });

    expect(JSON.stringify(result.current.state)).not.toContain(record.memberCredentials.privatekey);
    await act(() => result.current.onExport());

    await waitFor(() => expect(Share.open).toHaveBeenCalledTimes(1));
    const [{ url = "" }] = jest.mocked(Share.open).mock.calls[0];
    const exported = Buffer.from(url.replace("data:text/plain;base64,", ""), "base64").toString();
    expect(JSON.parse(exported)).toHaveProperty("settings");
    expect(exported).not.toContain(record.memberCredentials.privatekey);
  });

  describe("account private info", () => {
    const privateInfo = { ufvk: "uview1secret", transactions: [{ memo: "decoded" }] };
    const withAccount = (state: State) => ({
      ...state,
      accounts: {
        ...state.accounts,
        active: [{ id: "zcash-acc", privateInfo }] as unknown as State["accounts"]["active"],
      },
    });

    beforeEach(() => jest.mocked(Share.open).mockClear());

    it("shows and exports the state without the viewing key or decoded history", async () => {
      const { result } = renderHook(() => useApplicationStateAdapter(), {
        overrideInitialState: withAccount,
      });

      expect(JSON.stringify(result.current.state)).not.toContain("uview1secret");
      await act(() => result.current.onExport());

      await waitFor(() => expect(Share.open).toHaveBeenCalledTimes(1));
      const [{ url = "" }] = jest.mocked(Share.open).mock.calls[0];
      const exported = Buffer.from(url.replace("data:text/plain;base64,", ""), "base64").toString();
      expect(exported).not.toContain("uview1secret");
      expect(exported).not.toContain("decoded");
    });

    it("keeps the real private info when an edited state is applied", () => {
      const { result, store } = renderHook(() => useApplicationStateAdapter(), {
        overrideInitialState: withAccount,
      });

      act(() => result.current.onConfirm(result.current.state));

      const [account] = store.getState().accounts.active as unknown as Array<{
        privateInfo: unknown;
      }>;
      expect(account.privateInfo).toEqual(privateInfo);
    });
  });
});
