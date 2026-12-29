import { navigationEvents as events, navigationTransition } from "./navigationTransition";
import type { WorkspaceNavigationState } from "./types";

const start: WorkspaceNavigationState = { tabs: ["a", "b", "c"], active: "a" };

describe("navigationTransition", () => {
  it.each([
    ["opening a tool", events.open("d"), "push"],
    ["focusing another tab", events.focus("b"), "push"],
    ["opening a tool in split", events.openInSplit("b"), "replace"],
    ["closing the active tab", events.close("a"), "replace"],
    ["closing another tab", events.close("c"), "replace"],
    ["toggling the split", events.toggleSplit(), "replace"],
  ])("records %s as a %s", (_, event, history) => {
    expect(navigationTransition(start, event)?.history).toBe(history);
  });

  it("records closing the split as a replace", () => {
    expect(navigationTransition({ ...start, split: "b" }, events.closeSplit())).toEqual({
      next: start,
      history: "replace",
    });
  });

  it.each([
    ["focusing the split tool", events.focus("b")],
    ["opening the active tool in split", events.openInSplit("a")],
  ])("records %s, which swaps the panes, as a replace", (_, event) => {
    expect(navigationTransition({ ...start, split: "b" }, event)).toEqual({
      next: { ...start, active: "b", split: "a" },
      history: "replace",
    });
  });

  it("records opening an open tab that is already active as nothing", () => {
    expect(navigationTransition(start, events.open("a"))).toBeUndefined();
  });

  it.each([
    ["focusing the active tab", events.focus("a")],
    ["closing a missing split", events.closeSplit()],
    ["closing a tool that is not open", events.close("gone")],
  ])("records %s as nothing", (_, event) => {
    expect(navigationTransition(start, event)).toBeUndefined();
  });
});
