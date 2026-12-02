import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { createFakeSettingsDeveloperPort } from "./__tests__/fakeSettingsDeveloperPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import type { SettingsDeveloperPort } from "./ports";
import { useSettingsDeveloperViewModel } from "./useSettingsDeveloperViewModel";

function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
  return <I18nWrapper>{children}</I18nWrapper>;
}

function renderViewModel(port: SettingsDeveloperPort = createFakeSettingsDeveloperPort()) {
  return renderHook(() => useSettingsDeveloperViewModel({ port, testID: "settings-developer" }), {
    wrapper: Wrapper,
  });
}

const getRow = (
  rows: ReturnType<typeof renderViewModel>["result"]["current"]["rows"],
  id: string,
) => rows.find(row => row.id === id);

describe("useSettingsDeveloperViewModel", () => {
  it("lists the six Developer rows in order, with the wording shared by both apps", () => {
    const { result } = renderViewModel();

    expect(result.current.testID).toBe("settings-developer");
    expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: "developerMode", title: "Developer mode" },
      { id: "allowDebugApps", title: "Allow debug apps" },
      { id: "allowExperimentalApps", title: "Allow experimental apps" },
      { id: "mockAppUpdate", title: "Mock app update" },
      { id: "enablePlatformDevTools", title: "Enable platform dev tools" },
      { id: "exchangeDevMode", title: "Exchange dev mode" },
      { id: "exchangeTestPartnerMode", title: "Exchange in Test Partner Mode" },
    ]);
  });

  it("gives every row a description and a test id", () => {
    const { result } = renderViewModel();

    result.current.rows.forEach(row => {
      expect(row.description).toBeTruthy();
      expect(row.testID).toMatch(/^settings-developer-/);
    });
  });

  it("reflects the port values in the toggles", () => {
    const { result } = renderViewModel(
      createFakeSettingsDeveloperPort({ allowDebugApps: true, mockAppUpdate: true }),
    );

    expect(getRow(result.current.rows, "allowDebugApps")?.trailing).toEqual(
      expect.objectContaining({ type: "toggle", value: true }),
    );
    expect(getRow(result.current.rows, "allowExperimentalApps")?.trailing).toEqual(
      expect.objectContaining({ type: "toggle", value: false }),
    );
    expect(getRow(result.current.rows, "mockAppUpdate")?.trailing).toEqual(
      expect.objectContaining({ type: "toggle", value: true }),
    );
  });

  it.each([
    "developerMode",
    "allowDebugApps",
    "allowExperimentalApps",
    "mockAppUpdate",
    "enablePlatformDevTools",
    "exchangeTestPartnerMode",
  ] as const)("sends the new value of %s to the port", key => {
    const port = createFakeSettingsDeveloperPort();
    const { result } = renderViewModel(port);
    const trailing = getRow(result.current.rows, key)?.trailing;

    if (trailing?.type !== "toggle") throw new Error(`${key} is not a toggle`);
    trailing.onToggle(true);

    expect(port.setValue).toHaveBeenCalledWith({ key, value: true });
  });

  it("disables Developer mode when the app forces it", () => {
    const { result } = renderViewModel(
      createFakeSettingsDeveloperPort({ developerModeReadOnly: true }),
    );

    expect(getRow(result.current.rows, "developerMode")?.disabled).toBe(true);
    expect(getRow(result.current.rows, "allowDebugApps")?.disabled).toBeUndefined();
  });

  it("makes only Mock app update hideable", () => {
    const { result } = renderViewModel();

    expect(result.current.rows.filter(row => row.settingId).map(row => row.settingId)).toEqual([
      "mockAppUpdate",
    ]);
  });

  describe("Exchange dev mode", () => {
    const providerInfoRow = (
      rows: ReturnType<typeof renderViewModel>["result"]["current"]["rows"],
    ) => getRow(rows, "exchangeProviderInfo");

    it("shows no provider info row while it is off", () => {
      const { result } = renderViewModel();

      expect(providerInfoRow(result.current.rows)).toBeUndefined();
    });

    it("shows the provider info row with a disabled Apply button while it is on", () => {
      const { result } = renderViewModel(
        createFakeSettingsDeveloperPort({ exchangeDevMode: true }),
      );

      expect(providerInfoRow(result.current.rows)?.description).toBe(
        "Paste the provider's info in CAL format, then apply it",
      );
      expect(providerInfoRow(result.current.rows)?.trailing).toEqual(
        expect.objectContaining({
          type: "textInput",
          value: "",
          placeholder: "Provider info (CAL format)",
          submit: expect.objectContaining({ label: "Apply", disabled: true }),
        }),
      );
    });

    it("enables Apply once something is typed, and registers the info when applied", () => {
      const port = createFakeSettingsDeveloperPort({ exchangeDevMode: true });
      const { result } = renderViewModel(port);

      const typing = providerInfoRow(result.current.rows)?.trailing;
      if (typing?.type !== "textInput") throw new Error("not a text input");
      act(() => typing.onValueChange("cal-info"));

      const typed = providerInfoRow(result.current.rows)?.trailing;
      if (typed?.type !== "textInput") throw new Error("not a text input");
      expect(typed.value).toBe("cal-info");
      expect(typed.submit.disabled).toBe(false);

      act(() => typed.submit.onSelect());

      expect(port.applyExchangeProviderInfo).toHaveBeenCalledWith("cal-info");
      const applied = providerInfoRow(result.current.rows)?.trailing;
      if (applied?.type !== "textInput") throw new Error("not a text input");
      expect(applied.submit.disabled).toBe(true);
    });

    it("clears what was typed when the switch changes", () => {
      const port = createFakeSettingsDeveloperPort({ exchangeDevMode: true });
      const { result } = renderViewModel(port);
      const typing = providerInfoRow(result.current.rows)?.trailing;
      if (typing?.type !== "textInput") throw new Error("not a text input");
      act(() => typing.onValueChange("cal-info"));

      const toggle = getRow(result.current.rows, "exchangeDevMode")?.trailing;
      if (toggle?.type !== "toggle") throw new Error("not a toggle");
      act(() => toggle.onToggle(false));

      expect(port.setValue).toHaveBeenCalledWith({ key: "exchangeDevMode", value: false });
      const cleared = providerInfoRow(result.current.rows)?.trailing;
      if (cleared?.type !== "textInput") throw new Error("not a text input");
      expect(cleared.value).toBe("");
    });
  });
});
