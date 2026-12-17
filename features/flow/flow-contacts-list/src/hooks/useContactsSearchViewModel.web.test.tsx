import React, { type FC, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { contactsSlice } from "@domain/entity-contact";
import { mockContact, mockMeContact } from "@domain/entity-contact/schema.mock";
import avatarReducer from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import featureFlagsReducer from "@shared/feature-flags";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { useContactsSearchViewModel } from "./useContactsSearchViewModel";

const CHOSEN_AVATAR_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/yellow/beer.png";

function makeWrapper() {
  const me = mockMeContact();
  const featureFlags = featureFlagsReducer(undefined, { type: "@@INIT" });
  const store = configureStore({
    reducer: {
      contacts: contactsSlice.reducer,
      featureFlags: featureFlagsReducer,
      avatar: avatarReducer,
    },
    preloadedState: {
      contacts: {
        contacts: [me, mockContact({ id: "contact-ada", name: "Ada" })],
      },
      featureFlags: {
        ...featureFlags,
        resolved: { ...featureFlags.resolved, avatar: { enabled: true } },
      },
      avatar: mockAvatar({ icon: "beer", color: "yellow" }),
    },
  });
  const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
    <Provider store={store}>
      <ContactsI18nTestProvider>{children}</ContactsI18nTestProvider>
    </Provider>
  );

  return { Wrapper };
}

describe("useContactsSearchViewModel", () => {
  it("restores the full contacts list when the query is cleared", () => {
    const { Wrapper } = makeWrapper();
    const { result, rerender } = renderHook(
      ({ query }: { query: string }) => useContactsSearchViewModel(query),
      { initialProps: { query: "Ada" }, wrapper: Wrapper },
    );

    expect(result.current).toMatchObject({
      status: "results",
      displayMode: "populated",
      savedContacts: [{ name: "Ada" }],
    });
    expect("me" in result.current).toBe(false);

    rerender({ query: "" });

    expect(result.current).toMatchObject({
      displayMode: "populated",
      savedContacts: [{ name: "Ada" }],
    });
    expect("status" in result.current).toBe(false);
  });

  it("returns the avatar the user chose for the list, the results and the no-results state", () => {
    const { Wrapper } = makeWrapper();
    const { result, rerender } = renderHook(
      ({ query }: { query: string }) => useContactsSearchViewModel(query),
      { initialProps: { query: "" }, wrapper: Wrapper },
    );

    expect(result.current.meAvatarUrl).toBe(CHOSEN_AVATAR_URL);

    rerender({ query: "Ada" });
    expect(result.current.meAvatarUrl).toBe(CHOSEN_AVATAR_URL);

    rerender({ query: "Unknown" });
    expect(result.current.meAvatarUrl).toBe(CHOSEN_AVATAR_URL);
  });

  it("returns the local no-results state when no saved contact matches", () => {
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useContactsSearchViewModel("Unknown"), {
      wrapper: Wrapper,
    });

    expect(result.current).toMatchObject({
      status: "no-results",
      displayMode: "empty",
    });
    expect("me" in result.current).toBe(false);
  });
});
