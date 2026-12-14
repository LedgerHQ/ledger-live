import { getNewSettingsTrackingValue } from "./newSettingsTracking";

describe("getNewSettingsTrackingValue", () => {
  it.each([null, undefined])("sends the flag off with no hidden setting when it is %p", flag => {
    expect(getNewSettingsTrackingValue(flag)).toEqual({
      enabled: false,
      params: { hiddenSettings: [] },
    });
  });

  it("lists the rows the params hide while the flag is on", () => {
    expect(
      getNewSettingsTrackingValue({
        enabled: true,
        params: { hideMyLedgerProvider: true, hideMockAppUpdate: true },
      }),
    ).toEqual({
      enabled: true,
      params: { hiddenSettings: ["myLedgerProvider", "mockAppUpdate"] },
    });
  });

  it("lists no hidden setting while the flag is on without params", () => {
    expect(getNewSettingsTrackingValue({ enabled: true })).toEqual({
      enabled: true,
      params: { hiddenSettings: [] },
    });
  });

  it("lists no hidden setting while the flag is off, whatever its params", () => {
    expect(
      getNewSettingsTrackingValue({
        enabled: false,
        params: { hideMyLedgerProvider: true, hideMockAppUpdate: true },
      }),
    ).toEqual({ enabled: false, params: { hiddenSettings: [] } });
  });
});
