import React, { type FC, type ReactNode } from "react";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { contactsSlice } from "@domain/entity-contact";
import { mockContact, mockMeContact } from "@domain/entity-contact/schema.mock";
import {
  CHOSEN_AVATAR_TEST_URL,
  createAvatarTestStore,
  DEFAULT_AVATAR_TEST_URL,
} from "@features/platform-avatar/testing";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { useContactsListViewModel } from "./useContactsListViewModel";

function makeWrapper({ isAvatarEnabled }: { isAvatarEnabled: boolean }) {
  const store = createAvatarTestStore({
    isEnabled: isAvatarEnabled,
    reducers: { contacts: contactsSlice.reducer },
    preloadedState: {
      contacts: {
        contacts: [mockMeContact(), mockContact({ id: "contact-ada", name: "Ada" })],
      },
    },
  });
  const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
    <Provider store={store}>
      <ContactsI18nTestProvider>{children}</ContactsI18nTestProvider>
    </Provider>
  );

  return Wrapper;
}

describe("useContactsListViewModel", () => {
  it("returns the chosen avatar url when the avatar flag is on", () => {
    const { result } = renderHook(() => useContactsListViewModel(), {
      wrapper: makeWrapper({ isAvatarEnabled: true }),
    });

    expect(result.current.me.meAvatarUrl).toBe(CHOSEN_AVATAR_TEST_URL);
  });

  it("returns the default avatar url when the avatar flag is off", () => {
    const { result } = renderHook(() => useContactsListViewModel(), {
      wrapper: makeWrapper({ isAvatarEnabled: false }),
    });

    expect(result.current.me.meAvatarUrl).toBe(DEFAULT_AVATAR_TEST_URL);
  });
});
