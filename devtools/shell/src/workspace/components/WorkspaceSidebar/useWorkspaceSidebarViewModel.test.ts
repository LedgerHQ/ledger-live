import { activeSidebarValue } from "./useWorkspaceSidebarViewModel";

const groups = [
  { key: "pinned", title: "Pinned", tools: [{ id: "env", label: "Env" }] },
  {
    key: "Configuration",
    title: "Configuration",
    tools: [
      { id: "feature-flags", label: "Feature flags" },
      { id: "env", label: "Env" },
    ],
  },
];

describe("activeSidebarValue", () => {
  it("is empty with no focused tool", () => {
    expect(activeSidebarValue(groups, () => true, undefined)).toBe("");
  });

  it("is the focused tool when a group holding it is shown", () => {
    expect(activeSidebarValue(groups, key => key === "Configuration", "env")).toBe("env");
  });

  it("is the first group holding the focused tool when none shows it", () => {
    expect(activeSidebarValue(groups, () => false, "env")).toBe("pinned");
  });

  it("is empty when no group holds the focused tool", () => {
    expect(activeSidebarValue(groups, () => true, "trustchain")).toBe("");
  });
});
