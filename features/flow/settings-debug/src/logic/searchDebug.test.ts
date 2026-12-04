import type { DebugPlatform, SettingsDebugRowId } from "../model/debugVocabulary";
import { searchDebug, type DebugSearchHit } from "./searchDebug";

const texts = {
  entryTitle: ({ id }: { id: string }) => id,
  settingsRows: [
    { id: "userId", title: "User ID" },
    { id: "analyticsConsole", title: "Allow Analytics Console" },
    { id: "themeToggle", title: "Theme Toggle" },
    { id: "recoverDeeplinks", title: "Ledger Recover deeplinks environment" },
    { id: "mockServerTransport", title: "Mock server transport" },
    { id: "jsThreadMonitor", title: "JS thread monitor" },
    { id: "resetOnboardingState", title: "Reset onboarding state" },
    { id: "skipOnboarding", title: "Skip onboarding" },
  ] satisfies readonly { id: SettingsDebugRowId; title: string }[],
};

function labelOf(hit: DebugSearchHit): string {
  switch (hit.kind) {
    case "entry":
      return `entry:${hit.entry.id}`;
    case "settingsRow":
      return `row:${hit.row}`;
  }
}

const search = (query: string, platform: DebugPlatform = "mobile") =>
  searchDebug(query, platform, texts).map(labelOf);

const englishTitles: Record<string, string> = {
  featureFlags: "Feature flags",
  firmwareUpdate: "Firmware update",
  infoState: "Info state playground",
  mockAccounts: "Generate mock accounts",
  productTour: "Product tour",
  startTour: "Product and release tours",
};

const searchEnglish = (query: string) =>
  searchDebug(query, "mobile", {
    ...texts,
    entryTitle: ({ id }) => englishTitles[id] ?? id,
  }).map(labelOf);

describe("searchDebug", () => {
  it("returns nothing for an empty query", () => {
    expect(search("  ")).toEqual([]);
  });

  it("matches short queries literally against titles alone", () => {
    const hits = searchEnglish("fe");
    expect(hits).toContain("entry:featureFlags");
    expect(hits).not.toContain("entry:firmwareUpdate");
    expect(hits).not.toContain("entry:infoState");
    expect(search("sp")).not.toContain("entry:swap");
    expect(search("connectivity")).toEqual([]);
    expect(search("destructive")).toEqual([]);
  });

  it.each(["swa", "SwP", "sap", "swpa"])("finds Swap for %s", query => {
    expect(search(query)).toContain("entry:swap");
  });

  it("ranks exact and prefix matches before substring and fuzzy matches", () => {
    const hits = searchDebug("swap", "mobile", {
      ...texts,
      settingsRows: [
        { id: "themeToggle", title: "Test swaps" },
        { id: "analyticsConsole", title: "Swap tools" },
        { id: "userId", title: "Swamp" },
        { id: "skipOnboarding", title: "Swapper" },
      ],
    });
    expect(hits.map(labelOf)).toEqual([
      "entry:swap",
      "row:analyticsConsole",
      "row:skipOnboarding",
      "row:themeToggle",
      "row:userId",
    ]);
  });

  it("ranks the exact title before a longer prefix match", () => {
    expect(searchEnglish("product tour")).toEqual(["entry:productTour", "entry:startTour"]);
  });

  it("keeps fuzzy letters within one title word", () => {
    expect(searchEnglish("flag")).toEqual(["entry:featureFlags"]);
  });

  it("matches query words in any order", () => {
    expect(searchEnglish("accounts mock")).toContain("entry:mockAccounts");
  });

  it("finds the JS thread monitor in Performance on mobile, not on desktop", () => {
    expect(search("thread monitor")).toEqual(["row:jsThreadMonitor"]);
    expect(search("thread monitor", "desktop")).toEqual([]);
  });

  it("finds the onboarding state rows in Configuration", () => {
    expect(search("onboarding state")).toEqual(["row:resetOnboardingState"]);
    expect(search("skip onboarding")).toEqual(["row:skipOnboarding"]);
  });

  it("finds a tool by its title", () => {
    expect(search("mockaccountsbytype")).toEqual(["entry:mockAccountsByType"]);
  });

  it("finds the settings rows that already live in the package", () => {
    expect(search("theme toggle")).toEqual(["row:themeToggle"]);
    expect(search("analytics console")).toEqual(["row:analyticsConsole"]);
    expect(search("recover deeplinks")).toEqual(["row:recoverDeeplinks"]);
    expect(search("mock server transport")).toEqual(["row:mockServerTransport"]);
    expect(search("user id")).toEqual(["row:userId"]);
  });

  it("requires every query word in the title", () => {
    expect(search("theme missing")).toEqual([]);
  });

  it("does not list DevTools twice", () => {
    expect(search("devtools")).toEqual(["entry:devTools"]);
  });

  it("leaves out what the platform does not have", () => {
    expect(search("logs", "desktop")).toEqual([]);
    expect(search("performance", "desktop")).toEqual([]);
    expect(search("genericawarenessmodal", "mobile")).toEqual([]);
  });

  it("finds a desktop tool on desktop", () => {
    expect(search("genericawarenessmodal", "desktop")).toEqual(["entry:genericAwarenessModal"]);
  });
});
