import { Category } from "@devtools/registry";
import { Apps, Pin, Settings } from "@ledgerhq/lumen-ui-react/symbols";
import { groupIcon, PINNED_GROUP_KEY, sidebarGroups } from "./sidebarGroups";

const flags = { id: "feature-flags", label: "Feature flags" };
const env = { id: "env", label: "Env" };
const sync = { id: "cloud-sync", label: "Cloud sync" };
const categories = [
  { category: Category.CONFIGURATION, tools: [flags, env] },
  { category: Category.FEATURES_AND_FLOWS, tools: [sync] },
];

describe("sidebarGroups", () => {
  it("makes one group per category, in catalog order", () => {
    expect(sidebarGroups(categories, [])).toEqual([
      { key: Category.CONFIGURATION, title: Category.CONFIGURATION, tools: [flags, env] },
      { key: Category.FEATURES_AND_FLOWS, title: Category.FEATURES_AND_FLOWS, tools: [sync] },
    ]);
  });

  it("puts the pinned tools first, in pin order", () => {
    const [first, ...rest] = sidebarGroups(categories, ["cloud-sync", "feature-flags"]);
    expect(first).toEqual({ key: PINNED_GROUP_KEY, title: "Pinned", tools: [sync, flags] });
    expect(rest).toHaveLength(2);
  });

  it("has no Pinned group when no pinned tool is in the catalog", () => {
    expect(sidebarGroups(categories, ["trustchain"]).map(g => g.key)).toEqual([
      Category.CONFIGURATION,
      Category.FEATURES_AND_FLOWS,
    ]);
  });
});

describe("groupIcon", () => {
  it("gives the Pinned group a pin", () => {
    expect(groupIcon(PINNED_GROUP_KEY)).toBe(Pin);
  });

  it("gives a category group its category icon", () => {
    expect(groupIcon(Category.CONFIGURATION)).toBe(Settings);
  });

  it("gives another group a generic icon", () => {
    expect(groupIcon("other")).toBe(Apps);
  });
});
