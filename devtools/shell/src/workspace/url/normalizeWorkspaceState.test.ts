import { normalizeWorkspaceState } from "./normalizeWorkspaceState";

const knownTools = new Set(["env", "feature-flags", "cloud-sync", "trustchain"]);

describe("normalizeWorkspaceState", () => {
  it("keeps a navigation whose tools are all known", () => {
    const state = { tabs: ["env", "feature-flags"], active: "env", split: "feature-flags" };
    expect(normalizeWorkspaceState(state, knownTools)).toEqual(state);
  });

  it("returns an empty navigation for an empty state", () => {
    expect(normalizeWorkspaceState({ tabs: [] }, knownTools)).toEqual({ tabs: [] });
  });

  it("drops the unknown tabs and the unknown split", () => {
    expect(
      normalizeWorkspaceState({ tabs: ["env", "gone"], active: "env", split: "gone" }, knownTools),
    ).toEqual({ tabs: ["env"], active: "env" });
  });

  it("drops duplicated tabs and keeps the first occurrence", () => {
    expect(
      normalizeWorkspaceState({ tabs: ["env", "cloud-sync", "env"], active: "env" }, knownTools),
    ).toEqual({ tabs: ["env", "cloud-sync"], active: "env" });
  });

  it("adds a known active tool missing from the tabs", () => {
    expect(normalizeWorkspaceState({ tabs: ["env"], active: "cloud-sync" }, knownTools)).toEqual({
      tabs: ["env", "cloud-sync"],
      active: "cloud-sync",
    });
  });

  it("hands the main pane to the first tab when the active tool is unknown", () => {
    expect(
      normalizeWorkspaceState(
        { tabs: ["gone", "env", "feature-flags"], active: "gone" },
        knownTools,
      ),
    ).toEqual({ tabs: ["env", "feature-flags"], active: "env" });
  });

  it("hands the main pane to the first tab when there is no active tool", () => {
    expect(normalizeWorkspaceState({ tabs: ["env", "cloud-sync"] }, knownTools)).toEqual({
      tabs: ["env", "cloud-sync"],
      active: "env",
    });
  });

  it("keeps the split tool in split when another tab takes the main pane", () => {
    expect(
      normalizeWorkspaceState(
        { tabs: ["gone", "env", "feature-flags"], active: "gone", split: "env" },
        knownTools,
      ),
    ).toEqual({ tabs: ["env", "feature-flags"], active: "feature-flags", split: "env" });
  });

  it("moves the split tool to the main pane when it is the only tab left", () => {
    expect(
      normalizeWorkspaceState({ tabs: ["gone", "env"], active: "gone", split: "env" }, knownTools),
    ).toEqual({ tabs: ["env"], active: "env" });
  });

  it("drops a split tool equal to the active tool", () => {
    expect(
      normalizeWorkspaceState({ tabs: ["env"], active: "env", split: "env" }, knownTools),
    ).toEqual({ tabs: ["env"], active: "env" });
  });

  it("drops a split tool that is not one of the tabs", () => {
    expect(
      normalizeWorkspaceState({ tabs: ["env"], active: "env", split: "feature-flags" }, knownTools),
    ).toEqual({ tabs: ["env"], active: "env" });
  });

  it("is idempotent", () => {
    const messy = {
      tabs: ["gone", "env", "env", "feature-flags"],
      active: "gone",
      split: "feature-flags",
    };
    const once = normalizeWorkspaceState(messy, knownTools);
    expect(normalizeWorkspaceState(once, knownTools)).toEqual(once);
  });
});
