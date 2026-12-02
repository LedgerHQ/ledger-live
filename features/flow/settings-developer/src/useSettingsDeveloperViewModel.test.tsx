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

type ViewModelResult = ReturnType<typeof renderViewModel>["result"];
type Rows = ViewModelResult["current"]["rows"];

const getRow = (rows: Rows, id: string) => rows.find(row => row.id === id);

const urlRow = (rows: Rows) => getRow(rows, "catalogProviderUrl");

function submitOf(rows: Rows) {
  const trailing = urlRow(rows)?.trailing;
  if (trailing?.type !== "textInput") throw new Error("catalog provider url is not an input");
  return trailing.submit;
}

async function type(result: ViewModelResult, value: string): Promise<void> {
  const trailing = urlRow(result.current.rows)?.trailing;
  if (trailing?.type !== "textInput") throw new Error("catalog provider url is not an input");
  await act(async () => {
    trailing.onValueChange(value);
  });
}

function toggleCustom(result: ViewModelResult, value: boolean) {
  const trailing = getRow(result.current.rows, "catalogProviderMode")?.trailing;
  if (trailing?.type !== "toggle") throw new Error("catalog provider mode is not a toggle");
  act(() => trailing.onToggle(value));
}

function createDeferredCheck() {
  const resolvers: Array<(isCatalog: boolean) => void> = [];
  const check = () =>
    new Promise<boolean>(resolve => {
      resolvers.push(resolve);
    });
  return { check, resolvers };
}

describe("useSettingsDeveloperViewModel", () => {
  it("lists the seven Developer rows in order, with the wording shared by both apps", () => {
    const { result } = renderViewModel();

    expect(result.current.testID).toBe("settings-developer");
    expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: "developerMode", title: "Developer mode" },
      { id: "allowDebugApps", title: "Allow debug apps" },
      { id: "allowExperimentalApps", title: "Allow experimental apps" },
      { id: "mockAppUpdate", title: "Mock app update" },
      { id: "catalogProviderMode", title: "Set the catalog apps provider" },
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

  it("makes only Mock app update and the catalog provider hideable", () => {
    const { result } = renderViewModel();

    expect(result.current.rows.filter(row => row.settingId).map(row => row.settingId)).toEqual([
      "mockAppUpdate",
      "myLedgerProvider",
    ]);
  });

  describe("Catalog provider", () => {
    it("shows the switch off and no field while the production catalog is used", () => {
      const { result } = renderViewModel();

      expect(getRow(result.current.rows, "catalogProviderMode")?.trailing).toEqual(
        expect.objectContaining({ type: "toggle", value: false }),
      );
      expect(urlRow(result.current.rows)).toBeUndefined();
    });

    it("shows the switch on and the field holding the URL when a custom provider is set", () => {
      const { result } = renderViewModel(
        createFakeSettingsDeveloperPort({ catalogProvider: "https://catalog.test" }),
      );

      expect(getRow(result.current.rows, "catalogProviderMode")?.trailing).toEqual(
        expect.objectContaining({ type: "toggle", value: true }),
      );
      expect(urlRow(result.current.rows)?.trailing).toEqual(
        expect.objectContaining({ type: "textInput", value: "https://catalog.test" }),
      );
      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("shows the field once the switch is turned on, without changing the provider", () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      toggleCustom(result, true);

      expect(urlRow(result.current.rows)).toBeDefined();
      expect(submitOf(result.current.rows).disabled).toBe(true);
      expect(port.setValue).toHaveBeenCalledWith({ key: "catalogProvider", value: "production" });
    });

    it("enables Apply once the typed URL serves a catalog, and sets it when applied", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);
      toggleCustom(result, true);

      await type(result, "https://catalog.test");

      expect(port.checkCatalogProvider).toHaveBeenCalledWith("https://catalog.test");
      expect(submitOf(result.current.rows)).toEqual(
        expect.objectContaining({ disabled: false, loading: false }),
      );
      act(() => submitOf(result.current.rows).onSelect());
      expect(port.setValue).toHaveBeenLastCalledWith({
        key: "catalogProvider",
        value: "https://catalog.test",
      });
    });

    it("keeps Apply disabled when the URL does not serve a catalog", async () => {
      const port = createFakeSettingsDeveloperPort();
      jest.mocked(port.checkCatalogProvider).mockResolvedValue(false);
      const { result } = renderViewModel(port);
      toggleCustom(result, true);

      await type(result, "https://nothing.test");

      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("keeps Apply disabled when the check fails", async () => {
      const port = createFakeSettingsDeveloperPort();
      jest.mocked(port.checkCatalogProvider).mockRejectedValue(new Error("network"));
      const { result } = renderViewModel(port);
      toggleCustom(result, true);

      await type(result, "https://down.test");

      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("shows Apply as loading while the check runs", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { check, resolvers } = createDeferredCheck();
      jest.mocked(port.checkCatalogProvider).mockImplementation(check);
      const { result } = renderViewModel(port);
      toggleCustom(result, true);

      await type(result, "https://slow.test");
      expect(submitOf(result.current.rows)).toEqual(
        expect.objectContaining({ disabled: true, loading: true }),
      );

      await act(async () => resolvers[0]?.(true));
      expect(submitOf(result.current.rows)).toEqual(
        expect.objectContaining({ disabled: false, loading: false }),
      );
    });

    it("ignores the answer of an older check", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { check, resolvers: answers } = createDeferredCheck();
      jest.mocked(port.checkCatalogProvider).mockImplementation(check);
      const { result } = renderViewModel(port);
      toggleCustom(result, true);

      await type(result, "https://first.test");
      await type(result, "https://second.test");
      await act(async () => answers[1]?.(false));
      await act(async () => answers[0]?.(true));

      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("goes back to the production catalog and clears the field when the switch is turned off", async () => {
      const port = createFakeSettingsDeveloperPort({ catalogProvider: "https://catalog.test" });
      const { result } = renderViewModel(port);

      toggleCustom(result, false);

      expect(port.setValue).toHaveBeenCalledWith({ key: "catalogProvider", value: "production" });
      expect(urlRow(result.current.rows)).toBeUndefined();
    });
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
