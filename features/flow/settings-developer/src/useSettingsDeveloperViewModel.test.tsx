import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import {
  createFakeScreenSettingsDeveloperPort,
  createFakeSettingsDeveloperPort,
} from "./__tests__/fakeSettingsDeveloperPort";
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

const catalogRow = (rows: Rows) => getRow(rows, "catalogProvider");
const catalogField = (rows: Rows) => catalogRow(rows)?.field;

function submitOf(rows: Rows) {
  const field = catalogField(rows);
  if (!field) throw new Error("the catalog provider field is not shown");
  return field.submit;
}

function segmentsOf(rows: Rows) {
  const trailing = catalogRow(rows)?.trailing;
  if (trailing?.type !== "segmented") throw new Error("the catalog provider is not segmented");
  return trailing;
}

function actionsOf(rows: Rows, id: string) {
  const trailing = getRow(rows, id)?.trailing;
  if (trailing?.type !== "actions") throw new Error(`the ${id} row has no actions`);
  return trailing;
}

async function type(result: ViewModelResult, value: string): Promise<void> {
  const field = catalogField(result.current.rows);
  if (!field) throw new Error("the catalog provider field is not shown");
  await act(async () => {
    field.onValueChange(value);
  });
}

function selectSegment(result: ViewModelResult, segment: "production" | "custom") {
  const { onSelectOption } = segmentsOf(result.current.rows);
  act(() => onSelectOption(segment));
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
  it("lists the Developer rows in order, with the wording shared by both apps", () => {
    const { result } = renderViewModel();

    expect(result.current.testID).toBe("settings-developer");
    expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: "developerMode", title: "Developer mode" },
      { id: "allowDebugApps", title: "Allow debug apps" },
      { id: "allowExperimentalApps", title: "Allow experimental apps" },
      { id: "mockAppUpdate", title: "Mock app update" },
      { id: "catalogProvider", title: "Set the catalog apps provider" },
      { id: "enablePlatformDevTools", title: "Enable platform dev tools" },
      { id: "addLocalApp", title: "Add a local app" },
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
    it("selects Production and shows no field while the production catalog is used", () => {
      const { result } = renderViewModel();

      expect(segmentsOf(result.current.rows)).toEqual(
        expect.objectContaining({
          value: "production",
          options: [
            { value: "production", label: "Production" },
            { value: "custom", label: "Custom" },
          ],
        }),
      );
      expect(catalogField(result.current.rows)).toBeUndefined();
    });

    it("selects Custom and fills the field with the URL when a custom provider is set", () => {
      const { result } = renderViewModel(
        createFakeSettingsDeveloperPort({ catalogProvider: "https://catalog.test" }),
      );

      expect(segmentsOf(result.current.rows).value).toBe("custom");
      expect(catalogField(result.current.rows)).toEqual(
        expect.objectContaining({ value: "https://catalog.test", helper: undefined }),
      );
      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("shows an empty field, without a message, once Custom is chosen", () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      selectSegment(result, "custom");

      expect(catalogField(result.current.rows)).toEqual(
        expect.objectContaining({ value: "", placeholder: "https://…", helper: undefined }),
      );
      expect(submitOf(result.current.rows).disabled).toBe(true);
      expect(port.setValue).toHaveBeenCalledWith({ key: "catalogProvider", value: "production" });
    });

    it("does nothing when the selected segment is chosen again", () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      selectSegment(result, "production");

      expect(port.setValue).not.toHaveBeenCalled();
    });

    it("says the URL serves apps, enables Apply, and sets the URL when applied", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);
      selectSegment(result, "custom");

      await type(result, "https://catalog.test");

      expect(port.checkCatalogProvider).toHaveBeenCalledWith("https://catalog.test");
      expect(catalogField(result.current.rows)?.helper).toEqual({
        text: "This catalog serves apps",
        status: "success",
      });
      expect(submitOf(result.current.rows)).toEqual(
        expect.objectContaining({ disabled: false, loading: false }),
      );
      act(() => submitOf(result.current.rows).onSelect());
      expect(port.setValue).toHaveBeenLastCalledWith({
        key: "catalogProvider",
        value: "https://catalog.test",
      });
    });

    it("says no apps were found, and keeps Apply disabled, when the URL does not serve a catalog", async () => {
      const port = createFakeSettingsDeveloperPort();
      jest.mocked(port.checkCatalogProvider).mockResolvedValue(false);
      const { result } = renderViewModel(port);
      selectSegment(result, "custom");

      await type(result, "https://nothing.test");

      expect(catalogField(result.current.rows)?.helper).toEqual({
        text: "No apps found at this URL",
        status: "error",
      });
      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("says no apps were found when the check fails", async () => {
      const port = createFakeSettingsDeveloperPort();
      jest.mocked(port.checkCatalogProvider).mockRejectedValue(new Error("network"));
      const { result } = renderViewModel(port);
      selectSegment(result, "custom");

      await type(result, "https://down.test");

      expect(catalogField(result.current.rows)?.helper?.status).toBe("error");
      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("says the URL is being checked, with Apply busy, while the check runs", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { check, resolvers } = createDeferredCheck();
      jest.mocked(port.checkCatalogProvider).mockImplementation(check);
      const { result } = renderViewModel(port);
      selectSegment(result, "custom");

      await type(result, "https://slow.test");
      expect(catalogField(result.current.rows)?.helper).toEqual({ text: "Checking…" });
      expect(submitOf(result.current.rows)).toEqual(
        expect.objectContaining({ disabled: true, loading: true }),
      );

      await act(async () => resolvers[0]?.(true));
      expect(submitOf(result.current.rows)).toEqual(
        expect.objectContaining({ disabled: false, loading: false }),
      );
    });

    it("removes the message when the field is emptied", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);
      selectSegment(result, "custom");

      await type(result, "https://catalog.test");
      await type(result, "");

      expect(catalogField(result.current.rows)?.helper).toBeUndefined();
    });

    it("ignores the answer of an older check", async () => {
      const port = createFakeSettingsDeveloperPort();
      const { check, resolvers: answers } = createDeferredCheck();
      jest.mocked(port.checkCatalogProvider).mockImplementation(check);
      const { result } = renderViewModel(port);
      selectSegment(result, "custom");

      await type(result, "https://first.test");
      await type(result, "https://second.test");
      await act(async () => answers[1]?.(false));
      await act(async () => answers[0]?.(true));

      expect(submitOf(result.current.rows).disabled).toBe(true);
    });

    it("goes back to the production catalog and hides the field when Production is chosen", () => {
      const port = createFakeSettingsDeveloperPort({ catalogProvider: "https://catalog.test" });
      const { result } = renderViewModel(port);

      selectSegment(result, "production");

      expect(port.setValue).toHaveBeenCalledWith({ key: "catalogProvider", value: "production" });
      expect(catalogField(result.current.rows)).toBeUndefined();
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

  describe("local apps", () => {
    const LOCAL_APPS = [
      { id: "my-dapp", name: "My dapp", url: "http://localhost:3000" },
      { id: "other-app", name: "Other app", url: "http://localhost:5173" },
    ];

    it("browses for a manifest or creates one from the add row", () => {
      const port = createFakeSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      const { buttons, menu } = actionsOf(result.current.rows, "addLocalApp");
      expect(buttons.map(({ label, appearance }) => ({ label, appearance }))).toEqual([
        { label: "Browse", appearance: undefined },
        { label: "Create", appearance: "accent" },
      ]);
      expect(menu).toBeUndefined();

      buttons[0].onSelect();
      buttons[1].onSelect();
      expect(port.importLocalApps).toHaveBeenCalledTimes(1);
      expect(port.createLocalApp).toHaveBeenCalledTimes(1);
    });

    it("shows one row per local app, with its name and URL, after the add row", () => {
      const { result } = renderViewModel(
        createFakeSettingsDeveloperPort({ localApps: LOCAL_APPS }),
      );

      const ids = result.current.rows.map(row => row.id);
      expect(ids.slice(ids.indexOf("addLocalApp"), ids.indexOf("addLocalApp") + 3)).toEqual([
        "addLocalApp",
        "localApp-my-dapp",
        "localApp-other-app",
      ]);
      expect(getRow(result.current.rows, "localApp-my-dapp")).toEqual(
        expect.objectContaining({
          title: "My dapp",
          description: "http://localhost:3000",
          testID: "settings-developer-local-app-my-dapp",
        }),
      );
    });

    it("opens, exports and deletes the local app of its row", () => {
      const port = createFakeSettingsDeveloperPort({ localApps: LOCAL_APPS });
      const { result } = renderViewModel(port);

      const { buttons, menu } = actionsOf(result.current.rows, "localApp-other-app");
      expect(buttons.map(({ label }) => label)).toEqual(["Open"]);
      expect(menu?.label).toBe("More actions");
      expect(menu?.items.map(({ label, appearance }) => ({ label, appearance }))).toEqual([
        { label: "Export", appearance: undefined },
        { label: "Delete", appearance: "red" },
      ]);

      buttons[0].onSelect();
      menu?.items[0].onSelect();
      menu?.items[1].onSelect();
      expect(port.openLocalApp).toHaveBeenCalledWith("other-app");
      expect(port.exportLocalApp).toHaveBeenCalledWith("other-app");
      expect(port.removeLocalApp).toHaveBeenCalledWith("other-app");
    });
  });

  describe("with local apps and the CAL reference in screens of the app", () => {
    it("lists the mobile rows: no platform dev tools, one add row and the CAL reference", () => {
      const { result } = renderViewModel(createFakeScreenSettingsDeveloperPort());

      expect(result.current.rows.map(({ id, title }) => ({ id, title }))).toEqual([
        { id: "developerMode", title: "Developer mode" },
        { id: "allowDebugApps", title: "Allow debug apps" },
        { id: "allowExperimentalApps", title: "Allow experimental apps" },
        { id: "mockAppUpdate", title: "Mock app update" },
        { id: "catalogProvider", title: "Set the catalog apps provider" },
        { id: "addLocalApp", title: "Add a local app" },
        { id: "calReference", title: "Custom CAL reference" },
        { id: "exchangeDevMode", title: "Exchange dev mode" },
        { id: "exchangeTestPartnerMode", title: "Exchange in Test Partner Mode" },
      ]);
    });

    it("opens the local apps screen from the add row, whose description mentions the manifest", () => {
      const port = createFakeScreenSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      const row = getRow(result.current.rows, "addLocalApp");
      expect(row?.description).toContain("manifest");
      if (row?.trailing?.type !== "chevron") throw new Error("the add row has no chevron");
      row.trailing.onSelect();

      expect(port.openLocalApps).toHaveBeenCalledTimes(1);
    });

    it("opens the CAL reference screen from its row", () => {
      const port = createFakeScreenSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      const trailing = getRow(result.current.rows, "calReference")?.trailing;
      if (trailing?.type !== "chevron") throw new Error("the CAL reference row has no chevron");
      trailing.onSelect();

      expect(port.openCalReference).toHaveBeenCalledTimes(1);
    });

    it("leaves out the CAL reference row when the app has no such screen", () => {
      const { openCalReference: _omitted, ...port } = createFakeScreenSettingsDeveloperPort();
      const { result } = renderViewModel(port);

      expect(getRow(result.current.rows, "calReference")).toBeUndefined();
    });

    it("shows the platform dev tools row once the app gives its value", () => {
      const { result } = renderViewModel(
        createFakeScreenSettingsDeveloperPort({ enablePlatformDevTools: true }),
      );

      expect(getRow(result.current.rows, "enablePlatformDevTools")).toBeDefined();
    });
  });
});
