import React, { type ReactElement } from "react";
import { HiddenSettingsProvider, type SettingId } from "@features/flow-settings";
import { DEBUG_TEST_IDS } from "../components/DebugMenu/debugTestIds";
import { DebugHub } from "../screens/DebugHub/DebugHub";
import { DebugSectionMenu } from "../screens/DebugSectionMenu/DebugSectionMenu";
import { resetSessionLayout } from "../hooks/useSessionLayout";
import type { DebugSectionId } from "../model/debugCatalog";
import type { DebugPlatform } from "../model/debugVocabulary";
import { createFakeDebugPort, FAKE_USER_ID } from "./fakeSettingsDebugPort";
import { I18nWrapper } from "./i18nWrapper";

/** What differs between the web and the native test libraries. */
export type DebugMenuTestDriver = Readonly<{
  platform: DebugPlatform;
  render: (ui: ReactElement) => void;
  select: (testID: string) => Promise<void>;
  type: (testID: string, text: string) => Promise<void>;
  queries: Readonly<{
    getByText: (text: string) => unknown;
    queryByText: (text: string) => unknown;
  }>;
}>;

const SECTIONS_SHOWN = {
  mobile: [
    "devtools",
    "featuresAndFlows",
    "configuration",
    "connectivity",
    "debugging",
    "information",
    "performance",
    "generators",
  ],
  desktop: [
    "devtools",
    "featuresAndFlows",
    "configuration",
    "connectivity",
    "debugging",
    "information",
    "generators",
  ],
} as const satisfies Record<DebugPlatform, readonly DebugSectionId[]>;

const SECTIONS_HIDDEN = {
  mobile: [],
  desktop: ["performance"],
} as const satisfies Record<DebugPlatform, readonly DebugSectionId[]>;

export function describeDebugHub(driver: DebugMenuTestDriver) {
  const { platform, queries, select, type } = driver;

  const renderHub = (rowsToHide: readonly SettingId[] = []) => {
    const { port, open } = createFakeDebugPort();
    driver.render(
      <I18nWrapper>
        <HiddenSettingsProvider rowsToHide={rowsToHide}>
          <DebugHub platform={platform} port={port} />
        </HiddenSettingsProvider>
      </I18nWrapper>,
    );
    return { open };
  };
  const search = (text: string) => type(DEBUG_TEST_IDS.search, text);

  describe(`DebugHub on ${platform}`, () => {
    beforeEach(resetSessionLayout);

    it("shows the sections the platform has, and hides the others", () => {
      renderHub();

      SECTIONS_SHOWN[platform].forEach(section => expect(queries.getByText(section)).toBeTruthy());
      SECTIONS_HIDDEN[platform].forEach(section => expect(queries.queryByText(section)).toBeNull());
    });

    it("opens the menu of the selected section", async () => {
      const { open } = renderHub();

      await select(DEBUG_TEST_IDS.node("section", "configuration"));

      expect(open).toHaveBeenCalledWith({ kind: "menu", section: "configuration" });
    });

    it("opens DevTools directly from the Devtools section", async () => {
      const { open } = renderHub();

      await select(DEBUG_TEST_IDS.node("section", "devtools"));

      expect(open).toHaveBeenCalledWith({ kind: "screen", screen: "devTools" });
    });

    describe("search", () => {
      it("finds a tool by its title and opens it", async () => {
        const { open } = renderHub();

        await search("deviceintent");
        await select(DEBUG_TEST_IDS.node("entry", "deviceIntentExecutor"));

        expect(queries.queryByText("devtools")).toBeNull();
        expect(open).toHaveBeenCalledWith({ kind: "screen", screen: "deviceIntentExecutor" });
      });

      it("opens DevTools from a fuzzy title match", async () => {
        const { open } = renderHub();
        await search("devtols");
        await select(DEBUG_TEST_IDS.node("entry", "devTools"));
        expect(open).toHaveBeenCalledWith({ kind: "screen", screen: "devTools" });
      });

      it.each([
        ["theme toggle", "Theme toggle", "Allow analytics console"],
        ["analytics console", "Allow analytics console", "Theme toggle"],
      ])("finds the %s row of the package alone", async (query, found, notFound) => {
        renderHub();

        await search(query);

        expect(queries.getByText(found)).toBeTruthy();
        expect(queries.queryByText(notFound)).toBeNull();
      });

      it("finds the Recover deeplinks environment row of the package alone", async () => {
        renderHub();

        await search("recover deeplinks");

        expect(queries.getByText("Ledger Recover deeplinks environment")).toBeTruthy();
        expect(queries.queryByText("Theme Toggle")).toBeNull();
      });

      it("finds the mock server transport row of the package alone", async () => {
        renderHub();

        await search("mock server transport");

        expect(queries.getByText("Mock server transport")).toBeTruthy();
        expect(queries.queryByText("mockServer")).toBeNull();
      });

      it.each([
        ["eip1559", ["Deactivate EIP1559 minimum priority fee gate"], "Enable network logs"],
        ["provider", ["My Ledger provider"], "Custom priority fee gate"],
        ["network logs", ["Enable network logs"], "My Ledger provider"],
        ["priority fee", ["Custom priority fee gate"], "Enable network logs"],
        ["base fee", ["Custom multiplier for the base fee"], "Custom priority fee gate"],
      ])("finds the %s rows moved from Experimental", async (query, found, notFound) => {
        renderHub();

        await search(query);

        found.forEach(title => expect(queries.getByText(title)).toBeTruthy());
        expect(queries.queryByText(notFound)).toBeNull();
      });

      it("says when nothing matches", async () => {
        renderHub();

        await search("zzzz");

        expect(queries.getByText("No debug tool matches your search")).toBeTruthy();
      });

      it("hides My Ledger provider from search results when myLedgerProvider is hidden", async () => {
        renderHub(["myLedgerProvider"]);

        await search("provider");

        expect(queries.queryByText("My Ledger provider")).toBeNull();
        expect(queries.getByText("No debug tool matches your search")).toBeVisible();
      });
    });
  });
}

export function describeDebugSectionMenu(driver: DebugMenuTestDriver) {
  const { platform, queries, select } = driver;

  const renderSection = (section: DebugSectionId, rowsToHide: readonly SettingId[] = []) => {
    const { port, open } = createFakeDebugPort();
    driver.render(
      <I18nWrapper>
        <HiddenSettingsProvider rowsToHide={rowsToHide}>
          <DebugSectionMenu section={section} platform={platform} port={port} />
        </HiddenSettingsProvider>
      </I18nWrapper>,
    );
    return { open, settings: port.settings };
  };

  describe(`DebugSectionMenu on ${platform}`, () => {
    it("runs the selected Debugging action through the settings port", async () => {
      const { settings } = renderSection("debugging");
      await select("settings-debug-restore-settings");
      expect(settings.restoreSettings).toHaveBeenCalledTimes(1);
      expect(settings.forgetDevices).not.toHaveBeenCalled();
      await select("settings-debug-forget-devices");
      expect(settings.forgetDevices).toHaveBeenCalledTimes(1);
    });

    it("lists the tools of the section that exist on the platform", () => {
      renderSection("featuresAndFlows");

      expect(queries.getByText("deviceIntentExecutor")).toBeTruthy();
      expect(queries.queryByText("logs")).toBeNull();
      expect(Boolean(queries.queryByText("swap"))).toBe(platform === "mobile");
      expect(Boolean(queries.queryByText("genericAwarenessModal"))).toBe(platform === "desktop");
    });

    it("opens the screen of the selected tool", async () => {
      const { open } = renderSection("featuresAndFlows");

      await select(DEBUG_TEST_IDS.node("entry", "deviceIntentExecutor"));

      expect(open).toHaveBeenCalledWith({ kind: "screen", screen: "deviceIntentExecutor" });
    });

    it("shows the user id in the Information section", () => {
      renderSection("information");

      expect(queries.getByText("User ID")).toBeTruthy();
      expect(queries.getByText(FAKE_USER_ID)).toBeTruthy();
    });

    it("shows the toggles and the Recover deeplinks environment in the Configuration section", () => {
      renderSection("configuration");

      expect(queries.getByText("Allow analytics console")).toBeTruthy();
      expect(queries.getByText("Theme toggle")).toBeTruthy();
      expect(queries.getByText("Ledger Recover deeplinks environment")).toBeTruthy();
      expect(queries.queryByText("User ID")).toBeNull();
    });

    it("shows the rows moved from Experimental in the Configuration section", () => {
      renderSection("configuration");

      expect(queries.getByText("My Ledger provider")).toBeTruthy();
      expect(queries.getByText("Deactivate EIP1559 minimum priority fee gate")).toBeTruthy();
      expect(queries.getByText("Custom priority fee gate")).toBeTruthy();
      expect(queries.getByText("Custom multiplier for the base fee")).toBeTruthy();
      expect(queries.getByText("Enable network logs")).toBeTruthy();
    });

    it("hides My Ledger provider in the Configuration section when myLedgerProvider is hidden", () => {
      renderSection("configuration", ["myLedgerProvider"]);

      expect(queries.queryByText("My Ledger provider")).toBeNull();
      expect(queries.getByText("Enable network logs")).toBeVisible();
    });

    it("lists the install set of apps tool on both platforms", () => {
      renderSection("featuresAndFlows");

      expect(queries.getByText("installSetOfApps")).toBeTruthy();
    });

    it("shows the mock server transport toggle in the Connectivity section", () => {
      renderSection("connectivity");

      expect(queries.getByText("Mock server transport")).toBeTruthy();
      expect(Boolean(queries.queryByText("httpTransport"))).toBe(platform === "mobile");
    });
  });
}
