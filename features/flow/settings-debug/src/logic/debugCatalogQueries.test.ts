import { DEBUG_SECTIONS } from "../model/debugCatalog";
import {
  findDebugNode,
  getEntriesOfSection,
  getVisibleSections,
  hasTag,
  isAvailableOn,
  isOpenableMenu,
  isSettingsRowOfSection,
  isSortedByTitle,
} from "./debugCatalogQueries";

describe("the sections", () => {
  it("are listed in the order of the hub", () => {
    expect(DEBUG_SECTIONS.map(({ id }) => id)).toEqual([
      "devtools",
      "featuresAndFlows",
      "configuration",
      "connectivity",
      "debugging",
      "information",
      "performance",
      "generators",
    ]);
  });
});

describe("getEntriesOfSection", () => {
  it("returns only the entries of the section that exist on the platform", () => {
    expect(getEntriesOfSection("connectivity", "mobile").map(({ id }) => id)).toEqual([
      "mockServer",
      "httpTransport",
    ]);
    expect(getEntriesOfSection("connectivity", "desktop")).toEqual([]);
  });

  it("keeps the declaration order of the catalog", () => {
    const ids = getEntriesOfSection("debugging", "mobile").map(({ id }) => id);

    expect(ids.slice(0, 3)).toEqual(["logs", "applicationState", "network"]);
  });
});

describe("isSortedByTitle", () => {
  it("sorts only the tools of Features and flows by title", () => {
    expect(DEBUG_SECTIONS.filter(({ id }) => isSortedByTitle(id)).map(({ id }) => id)).toEqual([
      "featuresAndFlows",
    ]);
  });

  it("lists the desktop tools of Features and flows", () => {
    expect(getEntriesOfSection("featuresAndFlows", "desktop").map(({ id }) => id)).toEqual([
      "startTour",
      "lottie",
      "deviceIntentExecutor",
      "connectNewDevice",
      "infoState",
      "deviceActionContent",
      "deviceOnboarding",
      "osUpdates",
      "installSetOfApps",
      "largeScreenUpsell",
      "customLockScreen",
      "postOnboarding",
      "deviceSimulation",
      "contentCards",
      "genericAwarenessModal",
      "analyticsConsentQa",
    ]);
  });

  it("leaves the DevTools shortcuts and the legacy menu as the tools of Configuration", () => {
    expect(getEntriesOfSection("configuration", "mobile").map(({ id }) => id)).toEqual([
      "featureFlags",
      "appToggles",
      "env",
      "coinConfig",
      "moreConfiguration",
    ]);
  });
});

describe("getVisibleSections", () => {
  it("shows the eight sections on mobile", () => {
    expect(getVisibleSections("mobile")).toHaveLength(8);
  });

  it("hides the sections that have nothing to show on desktop, except those with a settings row", () => {
    expect(getVisibleSections("desktop").map(({ id }) => id)).toEqual([
      "devtools",
      "featuresAndFlows",
      "configuration",
      "connectivity",
      "debugging",
      "information",
      "generators",
    ]);
  });
});

describe("the JS thread monitor row", () => {
  it("shows Performance on mobile only", () => {
    expect(getVisibleSections("mobile").map(({ id }) => id)).toContain("performance");
    expect(getVisibleSections("desktop").map(({ id }) => id)).not.toContain("performance");
  });

  it("is a row of Performance", () => {
    expect(isSettingsRowOfSection("jsThreadMonitor", "performance")).toBe(true);
  });
});

describe("isOpenableMenu", () => {
  it("accepts a section that shows a menu on the platform", () => {
    expect(isOpenableMenu("debugging", "mobile")).toBe(true);
  });

  it("rejects a section the platform hides, a redirect section and anything else", () => {
    expect(isOpenableMenu("performance", "desktop")).toBe(false);
    expect(isOpenableMenu("devtools", "mobile")).toBe(false);
    expect(isOpenableMenu("unknown", "mobile")).toBe(false);
  });
});

describe("isSettingsRowOfSection", () => {
  it("places the user id in Information and the toggles and Recover deeplinks in Configuration", () => {
    expect(isSettingsRowOfSection("userId", "information")).toBe(true);
    expect(isSettingsRowOfSection("analyticsConsole", "configuration")).toBe(true);
    expect(isSettingsRowOfSection("themeToggle", "configuration")).toBe(true);
    expect(isSettingsRowOfSection("recoverDeeplinks", "configuration")).toBe(true);
    expect(isSettingsRowOfSection("userId", "configuration")).toBe(false);
  });
});

describe("isAvailableOn", () => {
  it("tells where an entry exists", () => {
    const logs = findDebugNode("logs");
    const devTools = findDebugNode("devTools");

    if (logs?.kind !== "entry" || devTools?.kind !== "entry") throw new Error("missing entries");

    expect(isAvailableOn(logs, "mobile")).toBe(true);
    expect(isAvailableOn(logs, "desktop")).toBe(false);
    expect(isAvailableOn(devTools, "desktop")).toBe(true);
  });

  it("keeps a desktop tool off mobile", () => {
    const genericAwarenessModal = findDebugNode("genericAwarenessModal");

    if (genericAwarenessModal?.kind !== "entry") throw new Error("missing entry");

    expect(isAvailableOn(genericAwarenessModal, "desktop")).toBe(true);
    expect(isAvailableOn(genericAwarenessModal, "mobile")).toBe(false);
  });
});

describe("hasTag", () => {
  it("reads the tags of an entry", () => {
    const mockAccounts = findDebugNode("mockAccounts");

    if (mockAccounts?.kind !== "entry") throw new Error("missing entry");

    expect(hasTag(mockAccounts, "destructive")).toBe(true);
    expect(hasTag(mockAccounts, "ui")).toBe(false);
  });
});
