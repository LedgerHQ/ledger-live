import React, { type PropsWithChildren } from "react";
import { act, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { contactsSlice } from "@domain/entity-contact";
import featureFlagsReducer, { createFeatureFlagsMiddleware } from "@shared/feature-flags";
import { useContactsToolProps, type ContactsToolHost } from "./useContactsToolProps";

function renderTool(platform: "desktop" | "mobile", host: Partial<ContactsToolHost> = {}) {
  const store = configureStore({
    reducer: combineReducers({
      featureFlags: featureFlagsReducer,
      contacts: contactsSlice.reducer,
    }),
    middleware: gdm =>
      gdm({ serializableCheck: false }).concat(
        createFeatureFlagsMiddleware({ resolutionConfig: {} }),
      ),
  });
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  const setIntroductionDismissed = jest.fn();
  const { result } = renderHook(
    () =>
      useContactsToolProps(platform, {
        accounts: [],
        introductionDismissed: false,
        setIntroductionDismissed,
        ...host,
      }),
    { wrapper },
  );
  return { store, result, setIntroductionDismissed };
}

describe("useContactsToolProps", () => {
  it("labels the flag of the app", () => {
    expect(renderTool("desktop").result.current.flag.label).toBe("lwdContacts");
    expect(renderTool("mobile").result.current.flag.label).toBe("lwmContacts");
  });

  it("turns the flag of the app on, and only that one", () => {
    const { store, result } = renderTool("mobile");

    act(() => result.current.flag.setEnabled(true));

    expect(store.getState().featureFlags.overrides.lwmContacts).toMatchObject({ enabled: true });
    expect(store.getState().featureFlags.overrides.lwdContacts).toBeUndefined();
  });

  it("sets the new badge without touching the other parameters", () => {
    const { result } = renderTool("desktop");

    act(() => result.current.newBadge.setValue(true));

    expect(result.current.newBadge.value).toBe(true);
    expect(result.current.families.value).toEqual(["evm"]);
  });

  it("parses the address families typed by hand", () => {
    const { result } = renderTool("desktop");

    act(() => result.current.families.applyInput("evm, tron"));

    expect(result.current.families.value).toEqual(["evm", "tron"]);
  });

  it("parses the excluded currency ids typed by hand", () => {
    const { result } = renderTool("desktop");

    act(() => result.current.excludedCurrencyIds.applyInput("ethereum, bitcoin"));

    expect(result.current.excludedCurrencyIds.value).toEqual(["ethereum", "bitcoin"]);
  });

  it("hands the introduction state back to the host", () => {
    const { result, setIntroductionDismissed } = renderTool("desktop", {
      introductionDismissed: true,
    });

    result.current.introductionDismissed.setValue(false);

    expect(result.current.introductionDismissed.value).toBe(true);
    expect(setIntroductionDismissed).toHaveBeenCalledWith(false);
  });

  it("loads the sample contacts, then clears them", () => {
    const { store, result } = renderTool("desktop");

    act(() => result.current.actions.loadSamples());
    expect(store.getState().contacts.contacts.length).toBeGreaterThan(20);

    act(() => result.current.actions.clearContacts());
    expect(store.getState().contacts.contacts.every(({ isMe }) => isMe)).toBe(true);
  });

  it("restores the defaults by dropping the override", () => {
    const { store, result } = renderTool("desktop");
    act(() => result.current.flag.setEnabled(true));

    act(() => result.current.actions.restoreDefaults());

    expect(store.getState().featureFlags.overrides.lwdContacts).toBeUndefined();
  });
});
