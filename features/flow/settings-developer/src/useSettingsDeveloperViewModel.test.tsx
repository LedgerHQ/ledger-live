import React, { type ReactNode } from "react";
import { renderHook } from "@testing-library/react";
import { createFakeSettingsDeveloperPort } from "./__tests__/fakeSettingsDeveloperPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import type { SettingsDeveloperViewProps } from "./SettingsDeveloper.types";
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

const getRow = (rows: SettingsDeveloperViewProps["rows"], id: string) =>
  rows.find(row => row.id === id);

describe("useSettingsDeveloperViewModel", () => {
  it("lists the four Developer rows in order, with the wording shared by both apps", () => {
    const { result } = renderViewModel();

    expect(result.current.testID).toBe("settings-developer");
    expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: "developerMode", title: "Developer mode" },
      { id: "allowDebugApps", title: "Allow debug apps" },
      { id: "allowExperimentalApps", title: "Allow experimental apps" },
      { id: "mockAppUpdate", title: "Mock app update" },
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

  it.each(["developerMode", "allowDebugApps", "allowExperimentalApps", "mockAppUpdate"] as const)(
    "sends the new value of %s to the port",
    key => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);
      const trailing = getRow(result.current.rows, key)?.trailing;

      if (trailing?.type !== "toggle") throw new Error(`${key} is not a toggle`);
      trailing.onToggle(true);

      expect(port.setValue).toHaveBeenCalledWith({ key, value: true });
    },
  );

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
});
