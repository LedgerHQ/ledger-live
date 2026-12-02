import { renderHook } from "@testing-library/react";
import type { SettingsDebugValues } from "../../ports";
import {
  createFakeDebugPort,
  createFakeSettingsDebugPort,
} from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import type { DebugSectionId } from "../../model/debugCatalog";
import type { DebugPlatform } from "../../model/debugVocabulary";
import { useDebugSectionMenuViewModel } from "./useDebugSectionMenuViewModel";

function renderSectionMenu(section: DebugSectionId) {
  const { port, open } = createFakeDebugPort();
  const { result } = renderHook(
    () => useDebugSectionMenuViewModel({ section, platform: "mobile", port }),
    { wrapper: I18nWrapper },
  );
  return { viewModel: result.current, open };
}

const PROD_RECOVER = { id: "protect-prod", isProd: true } as const;

const rowIdsOf = (
  section: DebugSectionId,
  values: Partial<Omit<SettingsDebugValues, "userId">>,
  platform: DebugPlatform = "desktop",
) => {
  const { port } = createFakeDebugPort();
  const settings = createFakeSettingsDebugPort(values);
  const { result } = renderHook(
    () =>
      useDebugSectionMenuViewModel({
        section,
        platform,
        port: { ...port, settings },
      }),
    { wrapper: I18nWrapper },
  );
  return result.current.rows.map(({ id }) => id);
};

const tagOf = (section: DebugSectionId, entryId: string) =>
  renderSectionMenu(section).viewModel.rows.find(({ id }) => id === entryId)?.tag;

describe("useDebugSectionMenuViewModel", () => {
  it("marks the destructive tools with a warning tag", () => {
    expect(tagOf("generators", "mockAccounts")).toEqual({
      label: "Destructive",
      appearance: "warning",
    });
  });

  it("leaves the other tools untagged", () => {
    expect(tagOf("debugging", "logs")).toBeUndefined();
  });

  it("lists the tools of Features and flows by title, More features last", () => {
    const titles = renderSectionMenu("featuresAndFlows").viewModel.rows.map(({ title }) => title);

    expect(titles.slice(0, 4)).toEqual([
      "analyticsConsentQa",
      "contentCards",
      "customLockScreen",
      "deviceIntentExecutor",
    ]);
    expect(titles.slice(-3)).toEqual(["transactionsAlerts", "videos", "moreFeatures"]);
  });

  it("keeps the catalog order in the other sections", () => {
    expect(renderSectionMenu("connectivity").viewModel.rows.map(({ id }) => id)).toEqual([
      "mockServerTransport",
      "mockServer",
      "httpTransport",
    ]);
  });

  it.each([
    [
      "desktop",
      PROD_RECOVER,
      [
        "featureFlags",
        "env",
        "coinConfig",
        "analyticsConsole",
        "themeToggle",
        "recoverDeeplinks",
        "moreConfiguration",
      ],
    ],
    [
      "desktop",
      undefined,
      ["featureFlags", "env", "coinConfig", "analyticsConsole", "themeToggle", "moreConfiguration"],
    ],
    [
      "mobile",
      PROD_RECOVER,
      [
        "featureFlags",
        "env",
        "coinConfig",
        "analyticsConsole",
        "themeToggle",
        "recoverDeeplinks",
        "deviceSimulation",
        "moreConfiguration",
      ],
    ],
    [
      "mobile",
      undefined,
      [
        "featureFlags",
        "env",
        "coinConfig",
        "analyticsConsole",
        "themeToggle",
        "deviceSimulation",
        "moreConfiguration",
      ],
    ],
  ] as const)(
    "lists the DevTools shortcuts of Configuration first and More configuration last on %s (Recover flag: %o)",
    (platform, recoverDeeplinks, expectedIds) => {
      expect(rowIdsOf("configuration", { recoverDeeplinks }, platform)).toEqual(expectedIds);
    },
  );

  it("lists the Recover deeplinks row in Configuration only when the app has a Recover flag", () => {
    expect(rowIdsOf("configuration", { recoverDeeplinks: PROD_RECOVER })).toContain(
      "recoverDeeplinks",
    );
    expect(rowIdsOf("configuration", { recoverDeeplinks: undefined })).not.toContain(
      "recoverDeeplinks",
    );
  });

  it("lists the mock server transport row in Connectivity only when the app has the transport", () => {
    expect(rowIdsOf("connectivity", { mockServerTransport: true })).toEqual([
      "mockServerTransport",
    ]);
    expect(rowIdsOf("connectivity", { mockServerTransport: undefined })).toEqual([]);
  });

  it("goes back to the hub from the header", () => {
    const { viewModel, open } = renderSectionMenu("debugging");

    viewModel.header?.onBack();

    expect(open).toHaveBeenCalledWith({ kind: "hub" });
  });
});
