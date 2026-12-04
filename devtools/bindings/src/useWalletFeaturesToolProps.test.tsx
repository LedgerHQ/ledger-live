import React, { type PropsWithChildren } from "react";
import { act, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import featureFlagsReducer, { createFeatureFlagsMiddleware } from "@shared/feature-flags";
import {
  useWalletFeaturesToolProps,
  type WalletFeaturesFlagId,
  type WalletFeaturesToolActions,
} from "./useWalletFeaturesToolProps";

function renderTool(flagId: WalletFeaturesFlagId, actions?: WalletFeaturesToolActions) {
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
  const { result } = renderHook(() => useWalletFeaturesToolProps(flagId, actions), { wrapper });
  return { store, result };
}

const keysOf = (result: ReturnType<typeof renderTool>["result"]) =>
  result.current.params.map(param => param.key);

describe("useWalletFeaturesToolProps", () => {
  it("labels the flag of the app, with the value the app resolves", () => {
    const { result } = renderTool("lwdWallet40");

    expect(result.current.flag).toMatchObject({ label: "lwdWallet40", enabled: true });
    expect(result.current.flag.value).toMatchObject({ enabled: true });
  });

  it("offers the parameters of each app", () => {
    expect(keysOf(renderTool("lwdWallet40").result)).toEqual([
      "brazePlacement",
      "earnUpselling",
      "earnSimulator",
    ]);
    expect(keysOf(renderTool("lwmWallet40").result)).toEqual([
      "lazyOnboarding",
      "brazePlacement",
      "earnUpselling",
      "earnSimulator",
    ]);
  });

  it("turns the flag of the app off, and only that one", () => {
    const { store, result } = renderTool("lwmWallet40");

    act(() => result.current.flag.setEnabled(false));

    expect(store.getState().featureFlags.overrides.lwmWallet40).toMatchObject({ enabled: false });
    expect(store.getState().featureFlags.overrides.lwdWallet40).toBeUndefined();
    expect(result.current.flag.enabled).toBe(false);
  });

  it("turns one parameter on and keeps the flag state and the others", () => {
    const { store, result } = renderTool("lwdWallet40");

    act(() => result.current.setParam("earnSimulator", true));

    expect(store.getState().featureFlags.overrides.lwdWallet40).toMatchObject({
      enabled: true,
      params: { earnSimulator: true },
    });
    expect(result.current.params.find(param => param.key === "earnSimulator")?.enabled).toBe(true);
  });

  it("ignores a parameter the app does not offer", () => {
    const { store, result } = renderTool("lwdWallet40");

    act(() => result.current.setParam("lazyOnboarding", false));

    expect(store.getState().featureFlags.overrides.lwdWallet40).toBeUndefined();
  });

  it("turns the flag and every parameter on, then off", () => {
    const { result } = renderTool("lwdWallet40");

    act(() => result.current.setAll(false));
    expect(result.current.flag.enabled).toBe(false);
    expect(result.current.params.some(param => param.enabled)).toBe(false);

    act(() => result.current.setAll(true));
    expect(result.current.flag.enabled).toBe(true);
    expect(result.current.params.every(param => param.enabled)).toBe(true);
  });

  it("passes the actions of the host through", () => {
    const actions: WalletFeaturesToolActions = [{ id: "open", label: "Open", run: jest.fn() }];

    const { result } = renderTool("lwmWallet40", actions);

    expect(result.current.actions).toBe(actions);
  });

  it("offers no action by default", () => {
    const { result } = renderTool("lwdWallet40");

    expect(result.current.actions).toEqual([]);
  });
});
