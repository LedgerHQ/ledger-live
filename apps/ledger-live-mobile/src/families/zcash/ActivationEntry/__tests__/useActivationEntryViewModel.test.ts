import type { State } from "~/reducers/types";
import { renderHook, act, withFlagOverrides } from "@tests/test-renderer";
import { track } from "@shared/analytics";
import { NavigatorName, ScreenName } from "~/const";
import { useActivationEntryViewModel } from "../useActivationEntryViewModel";
import { setZcashShieldedFlagInFirebase } from "~/hooks/__tests__/zcashShieldedFlagState";

jest.mock("@features/platform-feature-flags", () =>
  require("~/hooks/__tests__/zcashShieldedFlagState").featureFlagsModuleWithFirebaseValue(),
);

const mockNavigate = jest.fn();

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const zcashAccount = { id: "acc-1", type: "Account", currency: { id: "zcash" } };

type Options = { flag?: boolean; account?: object; lastDevice?: string };

const render = ({ flag = true, account = zcashAccount, lastDevice }: Options = {}) => {
  setZcashShieldedFlagInFirebase(flag);
  return renderHook(() => useActivationEntryViewModel({ account: account as never }), {
    overrideInitialState: state =>
      lastDevice
        ? {
            ...state,
            settings: {
              ...state.settings,
              lastConnectedDevice: {
                modelId: lastDevice,
              } as State["settings"]["lastConnectedDevice"],
            },
          }
        : state,
  });
};

describe("useActivationEntryViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("is visible for a Zcash account that is not activated", () => {
    expect(render().result.current.visible).toBe(true);
  });

  it("is hidden when the flag is off", () => {
    expect(render({ flag: false }).result.current.visible).toBe(false);
  });

  it("is hidden when only the debug menu turns the flag on", () => {
    setZcashShieldedFlagInFirebase(false);
    const { result } = renderHook(
      () => useActivationEntryViewModel({ account: zcashAccount as never }),
      { overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: true } }) },
    );
    expect(result.current.visible).toBe(false);
  });

  it("is hidden for another currency", () => {
    const account = { ...zcashAccount, currency: { id: "bitcoin" } };
    expect(render({ account }).result.current.visible).toBe(false);
  });

  it("is hidden once activated", () => {
    const account = { ...zcashAccount, privateInfo: { syncState: "ready" } };
    expect(render({ account }).result.current.visible).toBe(false);
  });

  it("is hidden when the last connected device is a Nano S", () => {
    expect(render({ lastDevice: "nanoS" }).result.current.visible).toBe(false);
  });

  it("tracks the press and opens the flow with the account id only", () => {
    const { result } = render();

    act(() => result.current.onPress());

    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ button: "Enable private balance", flow: "exportUfvk" }),
    );
    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.ZcashActivationFlow, {
      screen: ScreenName.ZcashActivationBirthday,
      params: { accountId: "acc-1" },
    });
  });

  describe("after Later on the confirmation step", () => {
    const deferredAccount = {
      ...zcashAccount,
      privateInfo: { ufvk: "uview1", syncState: "stopped", lastSyncError: null },
    };

    it("offers to start the private sync, even on a Nano S", () => {
      const { result } = render({ account: deferredAccount, lastDevice: "nanoS" });

      expect(result.current.visible).toBe(true);
      expect(result.current.label).toBe("Start private sync");
    });

    it("stays hidden when the sync stopped on an error", () => {
      const account = {
        ...deferredAccount,
        privateInfo: { ...deferredAccount.privateInfo, lastSyncError: "boom" },
      };
      expect(render({ account }).result.current.visible).toBe(false);
    });

    it("marks the account ready to sync without opening the flow", () => {
      setZcashShieldedFlagInFirebase(true);
      const { result, store } = renderHook(
        () => useActivationEntryViewModel({ account: deferredAccount as never }),
        {
          overrideInitialState: (state: State) => ({
            ...state,
            accounts: {
              ...state.accounts,
              active: [deferredAccount] as unknown as State["accounts"]["active"],
            },
          }),
        },
      );

      act(() => result.current.onPress());

      const [saved] = store.getState().accounts.active as unknown as Array<typeof deferredAccount>;
      expect(saved.privateInfo).toEqual({ ...deferredAccount.privateInfo, syncState: "ready" });
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});
