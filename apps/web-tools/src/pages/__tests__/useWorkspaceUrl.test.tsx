import { act, renderHook } from "@testing-library/react";
import React, { type ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { useWorkspaceUrl } from "../useWorkspaceUrl";

const DEVICES = [
  { id: "1", appId: "lld", name: "lld desktop" },
  { id: "2", appId: "llm", name: "llm ios" },
];

const renderAt = (url: string) => {
  const setWireTarget = jest.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );
  const hook = renderHook(
    () => ({
      url: useWorkspaceUrl({ devices: DEVICES, setWireTarget }),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    { wrapper },
  );
  return { ...hook, setWireTarget };
};

describe("useWorkspaceUrl", () => {
  it("reads the open tools from the URL", () => {
    const { result } = renderAt("/dev-tools?tool=env&tabs=feature-flags,env&split=feature-flags");
    expect(result.current.url.navigation).toEqual({
      tabs: ["feature-flags", "env"],
      active: "env",
      split: "feature-flags",
    });
  });

  it("leaves the pairing to the relay's list of apps when it renders", () => {
    const { setWireTarget } = renderAt("/dev-tools?host=lld");
    expect(setWireTarget).not.toHaveBeenCalled();
  });

  it("pushes a change of active tool, so Back returns to the previous tool", () => {
    const { result } = renderAt("/dev-tools?tool=env&tabs=env&host=lld");
    act(() =>
      result.current.url.onNavigationChange(
        { tabs: ["env", "feature-flags"], active: "feature-flags" },
        { history: "push" },
      ),
    );
    expect(result.current.location.search).toBe(
      "?host=lld&tool=feature-flags&tabs=env,feature-flags",
    );

    act(() => result.current.navigate(-1));
    expect(result.current.url.navigation).toEqual({ tabs: ["env"], active: "env" });
  });

  it("replaces the URL for any other change, so Back skips it", () => {
    const { result } = renderAt("/dev-tools?tool=a&tabs=a");
    act(() =>
      result.current.url.onNavigationChange({ tabs: ["a", "b"], active: "b" }, { history: "push" }),
    );
    act(() =>
      result.current.url.onNavigationChange({ tabs: ["b"], active: "b" }, { history: "replace" }),
    );
    expect(result.current.location.search).toBe("?tool=b&tabs=b");

    act(() => result.current.navigate(-1));
    expect(result.current.url.navigation).toEqual({ tabs: ["a"], active: "a" });
  });

  it("pairs with the app picked in the settings and writes its app id as host", () => {
    const { result, setWireTarget } = renderAt("/dev-tools?tool=a&tabs=a");
    act(() => result.current.url.setTarget("1"));
    expect(setWireTarget).toHaveBeenCalledWith("1");
    expect(result.current.location.search).toBe("?host=lld&tool=a&tabs=a");
  });

  it("replaces the host when another app is picked", () => {
    const { result } = renderAt("/dev-tools?host=lld&tool=a&tabs=a");
    act(() => result.current.url.setTarget("2"));
    expect(result.current.location.search).toBe("?host=llm&tool=a&tabs=a");
  });

  it("removes the host when no app is picked", () => {
    const { result, setWireTarget } = renderAt("/dev-tools?host=lld&tool=a&tabs=a");
    act(() => result.current.url.setTarget(undefined));
    expect(setWireTarget).toHaveBeenCalledWith(undefined);
    expect(result.current.location.search).toBe("?tool=a&tabs=a");
  });
});
