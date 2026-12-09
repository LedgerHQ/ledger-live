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
      label: "Erases data",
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
      "deviceActionContent",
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

  it("lists the DevTools shortcuts first in Configuration, then the settings rows, and More configuration last", () => {
    expect(rowIdsOf("configuration", { recoverDeeplinks: PROD_RECOVER }, "mobile")).toEqual([
      "featureFlags",
      "appToggles",
      "env",
      "coinConfig",
      "analyticsConsole",
      "themeToggle",
      "recoverDeeplinks",
      "forceProvider",
      "eip1559MinimumFeesGate",
      "eip1559PriorityFeeLowerGate",
      "eip1559BaseFeeMultiplier",
      "networkLogs",
      "moreConfiguration",
    ]);
  });

  it("lists the onboarding state rows in Configuration, before the toggles, when the app provides them", () => {
    const { port } = createFakeDebugPort();
    const settings = {
      ...createFakeSettingsDebugPort(),
      resetOnboardingState: jest.fn(),
      skipOnboarding: jest.fn(),
    };
    const { result } = renderHook(
      () =>
        useDebugSectionMenuViewModel({
          section: "configuration",
          platform: "mobile",
          port: { ...port, settings },
        }),
      { wrapper: I18nWrapper },
    );

    expect(result.current.rows.map(({ id }) => id).slice(4, 7)).toEqual([
      "resetOnboardingState",
      "skipOnboarding",
      "analyticsConsole",
    ]);
  });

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

  it("lists the JS thread monitor row in Performance, before the startup tool, when the app has the monitor", () => {
    expect(rowIdsOf("performance", { jsThreadMonitor: false }, "mobile")).toEqual([
      "jsThreadMonitor",
      "startupPerformance",
    ]);
    expect(rowIdsOf("performance", { jsThreadMonitor: undefined }, "mobile")).toEqual([
      "startupPerformance",
    ]);
  });

  it("goes back to the hub from the header", () => {
    const { viewModel, open } = renderSectionMenu("debugging");

    viewModel.header?.onBack();

    expect(open).toHaveBeenCalledWith({ kind: "hub" });
  });
});
