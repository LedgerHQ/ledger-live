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
});
