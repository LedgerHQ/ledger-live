import { renderHook } from "@testing-library/react";
import type { SettingsDebugValues } from "../../ports";
import {
  createFakeDebugPort,
  createFakeSettingsDebugPort,
} from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import type { DebugSectionId } from "../../model/debugCatalog";
import { useDebugSectionMenuViewModel } from "./useDebugSectionMenuViewModel";

function renderSectionMenu(section: DebugSectionId) {
  const { port, open } = createFakeDebugPort();
  const { result } = renderHook(
    () => useDebugSectionMenuViewModel({ section, platform: "mobile", port }),
    { wrapper: I18nWrapper },
  );
  return { viewModel: result.current, open };
}

const rowIdsWith = (recoverDeeplinks: SettingsDebugValues["recoverDeeplinks"]) => {
  const { port } = createFakeDebugPort();
  const settings = createFakeSettingsDebugPort({ recoverDeeplinks });
  const { result } = renderHook(
    () =>
      useDebugSectionMenuViewModel({
        section: "configuration",
        platform: "desktop",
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
      "mockServer",
      "httpTransport",
    ]);
  });

  it("lists the Recover deeplinks row in Configuration only when the app has a Recover flag", () => {
    expect(rowIdsWith({ id: "protect-prod", isProd: true })).toContain("recoverDeeplinks");
    expect(rowIdsWith(undefined)).not.toContain("recoverDeeplinks");
  });

  it("goes back to the hub from the header", () => {
    const { viewModel, open } = renderSectionMenu("debugging");

    viewModel.header?.onBack();

    expect(open).toHaveBeenCalledWith({ kind: "hub" });
  });
});
