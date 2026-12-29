import { normalizeWorkspaceState } from "./normalizeWorkspaceState";
import { parseWorkspaceSearch, toWorkspaceSearch } from "./workspaceSearch";

describe("parseWorkspaceSearch", () => {
  it("reads the tool, the tabs and the split", () => {
    expect(
      parseWorkspaceSearch("?tool=env&tabs=feature-flags,env,trustchain&split=feature-flags"),
    ).toEqual({
      tabs: ["feature-flags", "env", "trustchain"],
      active: "env",
      split: "feature-flags",
    });
  });

  it("returns an empty navigation for an empty search", () => {
    expect(parseWorkspaceSearch("")).toEqual({ tabs: [] });
  });

  it("accepts URLSearchParams", () => {
    expect(parseWorkspaceSearch(new URLSearchParams({ tool: "env" }))).toEqual({
      tabs: [],
      active: "env",
    });
  });

  it("ignores empty ids in the tabs", () => {
    expect(parseWorkspaceSearch("?tabs=,env,,cloud-sync,")).toEqual({
      tabs: ["env", "cloud-sync"],
    });
  });

  it("ignores empty tool and split values", () => {
    expect(parseWorkspaceSearch("?tool=&split=")).toEqual({ tabs: [] });
  });

  it("does not read the params it does not own", () => {
    expect(parseWorkspaceSearch("?host=ws://localhost")).toEqual({ tabs: [] });
  });
});

describe("toWorkspaceSearch", () => {
  it("writes the tool, the tabs and the split", () => {
    expect(
      toWorkspaceSearch({
        tabs: ["feature-flags", "env", "trustchain"],
        active: "env",
        split: "feature-flags",
      }),
    ).toBe("?tool=env&tabs=feature-flags,env,trustchain&split=feature-flags");
  });

  it("writes nothing for an empty navigation", () => {
    expect(toWorkspaceSearch({ tabs: [] })).toBe("");
  });

  it("omits the split when there is none", () => {
    expect(toWorkspaceSearch({ tabs: ["env"], active: "env" })).toBe("?tool=env&tabs=env");
  });

  it("keeps the params it does not own", () => {
    expect(toWorkspaceSearch({ tabs: ["env"], active: "env" }, "?host=app&tool=old")).toBe(
      "?host=app&tool=env&tabs=env",
    );
  });

  it("removes the params of a field the navigation no longer has", () => {
    expect(toWorkspaceSearch({ tabs: ["env"], active: "env" }, "?split=old&host=app")).toBe(
      "?host=app&tool=env&tabs=env",
    );
  });
});

describe("workspace search round trip", () => {
  const knownTools = new Set(["env", "feature-flags", "trustchain"]);
  const navigations = [
    { tabs: [] },
    { tabs: ["env"], active: "env" },
    { tabs: ["feature-flags", "env", "trustchain"], active: "env", split: "feature-flags" },
  ];

  it.each(navigations)("gives back %j", navigation => {
    const search = toWorkspaceSearch(navigation);
    expect(normalizeWorkspaceState(parseWorkspaceSearch(search), knownTools)).toEqual(
      normalizeWorkspaceState(navigation, knownTools),
    );
    expect(parseWorkspaceSearch(search)).toEqual(navigation);
  });
});
