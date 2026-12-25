import { act, renderHook } from "@testing-library/react";
import { STORAGE_KEY, readDevToolsState, serialize } from "../../utils/devToolsStorageUtils";
import type { WorkspaceNavigationState } from "../state/types";
import { useWorkspaceNavigation } from "./useWorkspaceNavigation";

beforeEach(() => localStorage.clear());

const recentToolIds = () => readDevToolsState().recentToolIds;

describe("useWorkspaceNavigation", () => {
  describe("recent tools", () => {
    it("records each tool opened, most recent first", () => {
      const { result } = renderHook(() => useWorkspaceNavigation());
      act(() => result.current.open("a"));
      act(() => result.current.open("b"));
      expect(recentToolIds()).toEqual(["b", "a"]);
    });

    it("records a tool opened in split", () => {
      const { result } = renderHook(() => useWorkspaceNavigation());
      act(() => result.current.open("a"));
      act(() => result.current.open("b", { split: true }));
      expect(recentToolIds()).toEqual(["b", "a"]);
    });

    it("does not record a tab focused, a split toggled or a tool closed", () => {
      localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["c"] }));
      const { result } = renderHook(() =>
        useWorkspaceNavigation({ defaultNavigation: { tabs: ["a", "b"], active: "a" } }),
      );
      act(() => result.current.focus("b"));
      act(() => result.current.toggleSplit());
      act(() => result.current.close("a"));
      expect(recentToolIds()).toEqual(["c"]);
    });

    it("does not record a tool whose open changes nothing", () => {
      const { result } = renderHook(() =>
        useWorkspaceNavigation({ defaultNavigation: { tabs: ["a"], active: "a" } }),
      );
      act(() => result.current.open("a"));
      expect(recentToolIds()).toBeUndefined();
    });

    it("does not record the tabs it starts from", () => {
      renderHook(() => useWorkspaceNavigation({ defaultNavigation: { tabs: ["a"], active: "a" } }));
      expect(recentToolIds()).toBeUndefined();
    });
  });

  it("starts with no tab open", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    expect(result.current.tabs).toEqual([]);
    expect(result.current.active).toBeUndefined();
  });

  it("starts from a given state", () => {
    const { result } = renderHook(() =>
      useWorkspaceNavigation({ defaultNavigation: { tabs: ["a"], active: "a" } }),
    );
    expect(result.current.active).toBe("a");
  });

  it("runs the actions through the slice reducer", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    act(() => result.current.open("a"));
    act(() => result.current.open("b", { split: true }));
    expect(result.current).toMatchObject({ tabs: ["a", "b"], active: "a", split: "b" });
    act(() => result.current.focus("b"));
    expect(result.current).toMatchObject({ active: "b", split: "a" });
    act(() => result.current.closeSplit());
    expect(result.current.split).toBeUndefined();
    act(() => result.current.toggleSplit());
    expect(result.current.split).toBe("a");
    act(() => result.current.close("b"));
    expect(result.current).toMatchObject({ tabs: ["a"], active: "a" });
  });

  it("opens a tool in split, and records it as recent", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    act(() => result.current.open("a"));
    act(() => result.current.openInSplit("b"));
    expect(result.current).toMatchObject({ tabs: ["a", "b"], active: "a", split: "b" });
    expect(recentToolIds()).toEqual(["b", "a"]);
  });
});

describe("useWorkspaceNavigation changes", () => {
  const start: WorkspaceNavigationState = { tabs: ["a", "b"], active: "a" };

  it("reports each change with its history", () => {
    const onNavigationChange = jest.fn();
    const { result } = renderHook(() =>
      useWorkspaceNavigation({ defaultNavigation: start, onNavigationChange }),
    );
    act(() => result.current.focus("b"));
    act(() => result.current.close("a"));
    expect(onNavigationChange.mock.calls).toEqual([
      [{ tabs: ["a", "b"], active: "b" }, { history: "push" }],
      [{ tabs: ["b"], active: "b" }, { history: "replace" }],
    ]);
  });

  it("reports nothing when an action changes nothing", () => {
    const onNavigationChange = jest.fn();
    const { result } = renderHook(() =>
      useWorkspaceNavigation({ defaultNavigation: start, onNavigationChange }),
    );
    act(() => result.current.focus("a"));
    expect(onNavigationChange).not.toHaveBeenCalled();
  });
});

describe("useWorkspaceNavigation controlled", () => {
  const navigation = { tabs: ["a", "b"], active: "a" };

  it("shows the navigation of the host", () => {
    const { result } = renderHook(() => useWorkspaceNavigation({ navigation }));
    expect(result.current).toMatchObject(navigation);
  });

  it("keeps the navigation of the host until it changes it", () => {
    const onNavigationChange = jest.fn();
    const { result } = renderHook(() => useWorkspaceNavigation({ navigation, onNavigationChange }));
    act(() => result.current.focus("b"));
    expect(result.current.active).toBe("a");
    expect(onNavigationChange).toHaveBeenCalledWith(
      { tabs: ["a", "b"], active: "b" },
      { history: "push" },
    );
  });

  it("follows the navigation of the host when it changes", () => {
    const { result, rerender } = renderHook(
      ({ navigation: current }) => useWorkspaceNavigation({ navigation: current }),
      { initialProps: { navigation } },
    );
    rerender({ navigation: { tabs: ["a", "b"], active: "b" } });
    expect(result.current.active).toBe("b");
  });

  describe("normalization", () => {
    const knownTools = new Set(["a", "b"]);
    const messy = { tabs: ["a", "gone", "a"], active: "gone" };

    it("shows the normalized navigation at once", () => {
      const { result } = renderHook(() =>
        useWorkspaceNavigation({ navigation: messy, knownTools }),
      );
      expect(result.current).toMatchObject({ tabs: ["a"], active: "a" });
    });

    it("does not report it", () => {
      const onNavigationChange = jest.fn();
      const { rerender } = renderHook(() =>
        useWorkspaceNavigation({ navigation: messy, knownTools, onNavigationChange }),
      );
      rerender();
      expect(onNavigationChange).not.toHaveBeenCalled();
    });

    it("builds the next change on it", () => {
      const onNavigationChange = jest.fn();
      const { result } = renderHook(() =>
        useWorkspaceNavigation({ navigation: messy, knownTools, onNavigationChange }),
      );
      act(() => result.current.open("b"));
      expect(onNavigationChange).toHaveBeenCalledWith(
        { tabs: ["a", "b"], active: "b" },
        { history: "push" },
      );
    });
  });
});

describe("useWorkspaceNavigation before the next render", () => {
  const navigation: WorkspaceNavigationState = { tabs: ["a"], active: "a" };

  it("builds each change on the previous one while the host has not rendered it", () => {
    const onNavigationChange = jest.fn();
    const { result } = renderHook(() => useWorkspaceNavigation({ navigation, onNavigationChange }));
    act(() => result.current.open("b"));
    act(() => result.current.open("c"));
    expect(onNavigationChange).toHaveBeenLastCalledWith(
      { tabs: ["a", "b", "c"], active: "c" },
      { history: "push" },
    );
  });

  it("builds on the navigation the host renders next", () => {
    const onNavigationChange = jest.fn();
    const { result, rerender } = renderHook(
      ({ current }) => useWorkspaceNavigation({ navigation: current, onNavigationChange }),
      { initialProps: { current: navigation } },
    );
    act(() => result.current.open("b"));
    rerender({ current: { tabs: ["a", "x"], active: "x" } });
    act(() => result.current.open("c"));
    expect(onNavigationChange).toHaveBeenLastCalledWith(
      { tabs: ["a", "x", "c"], active: "c" },
      { history: "push" },
    );
  });

  it("applies two changes made in the same handler when it holds the state", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    act(() => {
      result.current.open("a");
      result.current.open("b");
    });
    expect(result.current).toMatchObject({ tabs: ["a", "b"], active: "b" });
  });
});

describe("useWorkspaceNavigation uncontrolled", () => {
  it("normalizes the default navigation without reporting it", () => {
    const onNavigationChange = jest.fn();
    const { result } = renderHook(() =>
      useWorkspaceNavigation({
        defaultNavigation: { tabs: ["a", "gone"], active: "gone" },
        knownTools: new Set(["a"]),
        onNavigationChange,
      }),
    );
    expect(result.current).toMatchObject({ tabs: ["a"], active: "a" });
    expect(onNavigationChange).not.toHaveBeenCalled();
  });
});
