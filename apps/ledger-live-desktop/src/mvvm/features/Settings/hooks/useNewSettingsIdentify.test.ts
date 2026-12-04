import { setOverride } from "@shared/feature-flags";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { updateIdentify } from "~/renderer/analytics/segment";
import { useNewSettingsIdentify } from "./useNewSettingsIdentify";

function renderWithNewSettings(enabled: boolean) {
  return renderHook(() => useNewSettingsIdentify(), {
    initialState: withFlagOverrides({ newSettings: { enabled } }),
  });
}

beforeEach(() => jest.mocked(updateIdentify).mockClear());

describe("useNewSettingsIdentify", () => {
  it("identifies nothing more while the flag keeps its first value", () => {
    const { rerender } = renderWithNewSettings(false);

    rerender();

    expect(updateIdentify).not.toHaveBeenCalled();
  });

  it("identifies again each time the flag changes", () => {
    const { store } = renderWithNewSettings(false);

    act(() => {
      store.dispatch(setOverride({ key: "newSettings", value: { enabled: true } }));
    });
    act(() => {
      store.dispatch(setOverride({ key: "newSettings", value: { enabled: false } }));
    });

    expect(updateIdentify).toHaveBeenCalledTimes(2);
  });

  it("identifies again when the params change the hidden settings", () => {
    const { store } = renderWithNewSettings(true);

    act(() => {
      store.dispatch(
        setOverride({
          key: "newSettings",
          value: {
            enabled: true,
            params: { hideMyLedgerProvider: true, hideMockAppUpdate: false },
          },
        }),
      );
    });

    expect(updateIdentify).toHaveBeenCalledTimes(1);
  });
});
