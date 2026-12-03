import type { DebugPlatform, SettingsDebugRowId } from "../model/debugVocabulary";
import { searchDebug, type DebugSearchHit } from "./searchDebug";

const texts = {
  sectionTitle: (section: string) => section,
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
    case "section":
      return `section:${hit.section.id}`;
    case "entry":
      return `entry:${hit.entry.id}`;
    case "settingsRow":
      return `row:${hit.row}`;
  }
}

const search = (query: string, platform: DebugPlatform = "mobile") =>
  searchDebug(query, platform, texts).map(labelOf);

describe("searchDebug", () => {
  it("returns nothing for an empty query", () => {
    expect(search("  ")).toEqual([]);
  });

  it("finds a category by its title, followed by its tools", () => {
    expect(search("connectivity")).toEqual([
      "section:connectivity",
      "entry:mockServer",
      "entry:httpTransport",
      "row:mockServerTransport",
    ]);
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

  it.each(["tester", "assets", "graphics"])(
    "finds the same lock-screen tool by %s on both platforms",
    tag => {
      expect(search(tag, "desktop")).toEqual(["entry:customLockScreen"]);
      expect(search(tag, "mobile")).toEqual(["entry:customLockScreen"]);
    },
  );

  it("finds a tool by a tag", () => {
    const hits = search("destructive");

    expect(hits).toEqual(
      expect.arrayContaining([
        "entry:mockAccounts",
        "entry:moreGenerators",
        "entry:storageMigration",
      ]),
    );
    expect(hits).not.toContain("entry:logs");
  });

  it("finds the settings rows that already live in the package", () => {
    expect(search("theme toggle")).toEqual(["row:themeToggle"]);
    expect(search("analytics console")).toEqual(["row:analyticsConsole"]);
    expect(search("recover deeplinks")).toEqual(["row:recoverDeeplinks"]);
    expect(search("mock server transport")).toEqual(["row:mockServerTransport"]);
    expect(search("user id")).toEqual(["row:userId"]);
  });

  it("lists the settings rows of a category typed alone", () => {
    expect(search("information")).toEqual(["section:information", "row:userId"]);
  });

  it("requires every word to match", () => {
    const hits = search("device qa");

    expect(hits).toEqual(
      expect.arrayContaining(["entry:deviceIntentExecutor", "entry:deviceOnboarding"]),
    );
    expect(hits).not.toContain("entry:analyticsConsentQa");
  });

  it("does not list DevTools twice", () => {
    expect(search("devtools")).toEqual(["section:devtools"]);
  });

  it("leaves out what the platform does not have", () => {
    expect(search("logs", "desktop")).toEqual([]);
    expect(search("performance", "desktop")).toEqual([]);
    expect(search("genericawarenessmodal", "mobile")).toEqual([]);
  });

  it("finds a desktop tool on desktop", () => {
    expect(search("genericawarenessmodal", "desktop")).toEqual(["entry:genericAwarenessModal"]);
  });

  it("shows Connectivity on desktop with its settings row alone", () => {
    expect(search("connectivity", "desktop")).toEqual([
      "section:connectivity",
      "row:mockServerTransport",
    ]);
  });
});
