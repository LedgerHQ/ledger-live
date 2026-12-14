import { Keyboard } from "react-native";
import { renderHook } from "@tests/test-renderer";
import { saveSettings } from "~/db";
import { setHideBalance, setMevProtection } from "@domain/entity-settings-security";
import { useApplyMockServerSessionChange } from "./useApplyMockServerSessionChange";

jest.mock("~/db", () => ({ saveSettings: jest.fn(), saveKnownDevices: jest.fn() }));
jest.mock("react-native-restart", () => ({ __esModule: true, default: { restart: jest.fn() } }));

describe("useApplyMockServerSessionChange", () => {
  beforeEach(() => {
    jest.mocked(saveSettings).mockClear();
    jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
  });

  it("saves the preferences owned outside the legacy settings before the restart", async () => {
    const { result, store } = renderHook(() => useApplyMockServerSessionChange());
    store.dispatch(setHideBalance(true));
    store.dispatch(setMevProtection(false));

    await result.current({
      settings: { enabled: false, url: "", token: "" },
      sessionDeviceIds: new Set(),
    });

    expect(saveSettings).toHaveBeenCalledWith(
      expect.objectContaining({ discreetMode: true, mevProtection: false }),
    );
  });
});
