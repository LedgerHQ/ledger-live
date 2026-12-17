import React, { type FC, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import avatarReducer from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { contactsSlice } from "@domain/entity-contact";
import { mockContact, mockMeContact } from "@domain/entity-contact/schema.mock";
import featureFlagsReducer from "@shared/feature-flags";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { useContactsListViewModel } from "./useContactsListViewModel";

const CHOSEN_AVATAR_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/yellow/beer.png";
const DEFAULT_AVATAR_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/black/user.png";

function makeWrapper(isAvatarEnabled: boolean) {
  const featureFlags = featureFlagsReducer(undefined, { type: "@@INIT" });
  const store = configureStore({
    reducer: {
      contacts: contactsSlice.reducer,
      featureFlags: featureFlagsReducer,
      avatar: avatarReducer,
    },
    preloadedState: {
      contacts: {
        contacts: [mockMeContact(), mockContact({ id: "contact-ada", name: "Ada" })],
      },
      featureFlags: {
        ...featureFlags,
        resolved: { ...featureFlags.resolved, avatar: { enabled: isAvatarEnabled } },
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

describe("useContactsListViewModel", () => {
  it("returns the avatar the user chose when the avatar flag is on", () => {
    const { Wrapper } = makeWrapper(true);
    const { result } = renderHook(() => useContactsListViewModel(), { wrapper: Wrapper });

    expect(result.current).toMatchObject({
      displayMode: "populated",
      meAvatarUrl: CHOSEN_AVATAR_URL,
      me: { isMe: true },
    });
  });

  it("returns the default avatar when the avatar flag is off", () => {
    const { Wrapper } = makeWrapper(false);
    const { result } = renderHook(() => useContactsListViewModel(), { wrapper: Wrapper });

    expect(result.current.meAvatarUrl).toBe(DEFAULT_AVATAR_URL);
  });
});
