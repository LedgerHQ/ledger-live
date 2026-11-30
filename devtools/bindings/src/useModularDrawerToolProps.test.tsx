import React, { type PropsWithChildren } from "react";
import { act, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import featureFlagsReducer, { createFeatureFlagsMiddleware } from "@shared/feature-flags";
import {
  useModularDrawerToolProps,
  type ModularDrawerFlagId,
  type ModularDrawerToolTrigger,
} from "./useModularDrawerToolProps";

const TRIGGER: ModularDrawerToolTrigger = {
  controls: [],
  actions: [{ id: "open", label: "Open", run: jest.fn() }],
};

function renderTool(flagId: ModularDrawerFlagId) {
  const store = configureStore({
    reducer: { featureFlags: featureFlagsReducer },
    middleware: gdm =>
      gdm({ serializableCheck: false }).concat(
        createFeatureFlagsMiddleware({ resolutionConfig: {} }),
      ),
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useModularDrawerToolProps(flagId, TRIGGER), { wrapper });
  return { store, result };
}

describe("useModularDrawerToolProps", () => {
  it("reads the flag of the app off by default, labelled with its id", () => {
    const { result } = renderTool("lldModularDrawer");

    expect(result.current.flag).toMatchObject({ label: "lldModularDrawer", enabled: false });
  });

  it("turns the flag of the app on, and only that one", () => {
    const { store, result } = renderTool("llmModularDrawer");

    act(() => result.current.flag.setEnabled(true));

    expect(store.getState().featureFlags.overrides.llmModularDrawer).toMatchObject({
      enabled: true,
    });
    expect(store.getState().featureFlags.overrides.lldModularDrawer).toBeUndefined();
    expect(result.current.flag.enabled).toBe(true);
  });

  it("passes the controls and actions of the host through", () => {
    const { result } = renderTool("lldModularDrawer");

    expect(result.current.controls).toBe(TRIGGER.controls);
    expect(result.current.actions).toBe(TRIGGER.actions);
  });
});
