import type { ToolId } from "@devtools/registry";
import {
  workspaceNavigationInitialState,
  workspaceNavigationSlice,
  type WorkspaceNavigationState,
} from "./workspaceNavigationSlice";

const { actions, reducer } = workspaceNavigationSlice;

const TOOLS = ["a", "b", "c"];
const SEQUENCE_LENGTH = 4;
const ALL_ACTIONS = [
  ...TOOLS.flatMap(id => [
    actions.open(id),
    actions.open(id, { split: true }),
    actions.close(id),
    actions.focus(id),
  ]),
  actions.toggleSplit(),
  actions.closeSplit(),
];

const describeAction = ({ type, payload }: { type: string; payload?: unknown }) =>
  `${type.split("/")[1]}${payload === undefined ? "" : ` ${JSON.stringify(payload)}`}`;

const violationsOf = ({ tabs, active, split }: WorkspaceNavigationState) =>
  [
    active !== undefined && !tabs.includes(active) && "active is not a tab",
    tabs.length > 0 && active === undefined && "no active tab",
    split !== undefined && !tabs.includes(split) && "split is not a tab",
    split !== undefined && split === active && "split is the active tab",
    new Set(tabs).size !== tabs.length && "a tab is open twice",
  ].filter(Boolean);

const state = (tabs: ToolId[], active?: ToolId, split?: ToolId): WorkspaceNavigationState => ({
  tabs,
  active,
  split,
});

describe("workspaceNavigationSlice", () => {
  it("starts with no tab open", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual(workspaceNavigationInitialState);
  });

  describe("open", () => {
    it("adds the tool as a tab and makes it active", () => {
      expect(reducer(state(["a"], "a"), actions.open("b"))).toEqual(state(["a", "b"], "b"));
    });

    it("activates an open tab without adding it twice", () => {
      expect(reducer(state(["a", "b"], "b"), actions.open("a"))).toEqual(state(["a", "b"], "a"));
    });

    it("swaps the panes when the split tool opens in the main pane", () => {
      expect(reducer(state(["a", "b"], "a", "b"), actions.open("b"))).toEqual(
        state(["a", "b"], "b", "a"),
      );
    });

    it("opens the tool in the split pane", () => {
      expect(reducer(state(["a"], "a"), actions.open("b", { split: true }))).toEqual(
        state(["a", "b"], "a", "b"),
      );
    });

    it("opens the first tool in the main pane, even in split", () => {
      expect(reducer(workspaceNavigationInitialState, actions.open("a", { split: true }))).toEqual(
        state(["a"], "a"),
      );
    });

    it("swaps the panes when the active tool opens in split", () => {
      expect(reducer(state(["a", "b"], "a", "b"), actions.open("a", { split: true }))).toEqual(
        state(["a", "b"], "b", "a"),
      );
    });

    it("moves the active tool to the split pane and activates its neighbour", () => {
      expect(reducer(state(["a", "b"], "a"), actions.open("a", { split: true }))).toEqual(
        state(["a", "b"], "b", "a"),
      );
    });

    it("does not split the only tab with itself", () => {
      expect(reducer(state(["a"], "a"), actions.open("a", { split: true }))).toEqual(
        state(["a"], "a"),
      );
    });
  });

  describe("close", () => {
    it("focuses the next tab when the active tab closes", () => {
      expect(reducer(state(["a", "b", "c"], "b"), actions.close("b"))).toEqual(
        state(["a", "c"], "c"),
      );
    });

    it("focuses the previous tab when the last active tab closes", () => {
      expect(reducer(state(["a", "b", "c"], "c"), actions.close("c"))).toEqual(
        state(["a", "b"], "b"),
      );
    });

    it("skips the split tab when it picks the neighbour", () => {
      expect(reducer(state(["a", "b", "c"], "a", "b"), actions.close("a"))).toEqual(
        state(["b", "c"], "c", "b"),
      );
    });

    it("moves the split tool to the main pane when it is the only tab left", () => {
      expect(reducer(state(["a", "b"], "a", "b"), actions.close("a"))).toEqual(state(["b"], "b"));
    });

    it("clears the split when the split tab closes", () => {
      expect(reducer(state(["a", "b", "c"], "a", "b"), actions.close("b"))).toEqual(
        state(["a", "c"], "a"),
      );
    });

    it("keeps active and split when another tab closes", () => {
      expect(reducer(state(["a", "b", "c"], "a", "b"), actions.close("c"))).toEqual(
        state(["a", "b"], "a", "b"),
      );
    });

    it("leaves no active tab when the last tab closes", () => {
      expect(reducer(state(["a"], "a"), actions.close("a"))).toEqual(state([]));
    });

    it("ignores a tool that is not open", () => {
      const current = state(["a"], "a");
      expect(reducer(current, actions.close("z"))).toBe(current);
    });
  });

  describe("focus", () => {
    it("activates an open tab", () => {
      expect(reducer(state(["a", "b"], "a"), actions.focus("b"))).toEqual(state(["a", "b"], "b"));
    });

    it("swaps the panes when the split tab is focused", () => {
      expect(reducer(state(["a", "b"], "a", "b"), actions.focus("b"))).toEqual(
        state(["a", "b"], "b", "a"),
      );
    });

    it("ignores a tool that is not open", () => {
      const current = state(["a"], "a");
      expect(reducer(current, actions.focus("z"))).toBe(current);
    });
  });

  describe("toggleSplit", () => {
    it("splits with the tab next to the active one", () => {
      expect(reducer(state(["a", "b", "c"], "b"), actions.toggleSplit())).toEqual(
        state(["a", "b", "c"], "b", "c"),
      );
    });

    it("closes the split when there is one", () => {
      expect(reducer(state(["a", "b"], "a", "b"), actions.toggleSplit())).toEqual(
        state(["a", "b"], "a"),
      );
    });

    it("does nothing with a single tab", () => {
      const current = state(["a"], "a");
      expect(reducer(current, actions.toggleSplit())).toBe(current);
    });
  });

  describe("closeSplit", () => {
    it("clears the split and keeps its tab open", () => {
      expect(reducer(state(["a", "b"], "a", "b"), actions.closeSplit())).toEqual(
        state(["a", "b"], "a"),
      );
    });
  });

  describe("invariants", () => {
    it("hold after every sequence of four actions over three tools", () => {
      const violations: string[] = [];
      const explore = (current: WorkspaceNavigationState, path: string[]) => {
        if (path.length === SEQUENCE_LENGTH) return;
        for (const action of ALL_ACTIONS) {
          const next = reducer(current, action);
          const steps = [...path, describeAction(action)];
          violations.push(
            ...violationsOf(next).map(violation => `${steps.join(" > ")}: ${violation}`),
          );
          explore(next, steps);
        }
      };
      explore(workspaceNavigationInitialState, []);
      expect(violations).toEqual([]);
    });
  });
});
