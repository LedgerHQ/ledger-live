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
import { useContactsSearchViewModel } from "./useContactsSearchViewModel";

function makeWrapper({ isAvatarEnabled = true }: { isAvatarEnabled?: boolean } = {}) {
  const me = mockMeContact();
  const store = createAvatarTestStore({
    isEnabled: isAvatarEnabled,
    reducers: { contacts: contactsSlice.reducer },
    preloadedState: {
      contacts: {
        contacts: [me, mockContact({ id: "contact-ada", name: "Ada" })],
      },
    },
  });
  const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
    <Provider store={store}>
      <ContactsI18nTestProvider>{children}</ContactsI18nTestProvider>
    </Provider>
  );

  return { Wrapper };
}

function getMeAvatarUrl(viewModel: ReturnType<typeof useContactsSearchViewModel>) {
  return "me" in viewModel ? viewModel.me?.meAvatarUrl : undefined;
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

  it.each([
    ["a blank query", ""],
    ["a query matching Me", "me"],
  ])("returns the chosen avatar url of Me for %s when the avatar flag is on", (_name, query) => {
    const { Wrapper } = makeWrapper({ isAvatarEnabled: true });
    const { result } = renderHook(() => useContactsSearchViewModel(query), { wrapper: Wrapper });

    expect(getMeAvatarUrl(result.current)).toBe(CHOSEN_AVATAR_TEST_URL);
  });

  it("returns the default avatar url of Me when the avatar flag is off", () => {
    const { Wrapper } = makeWrapper({ isAvatarEnabled: false });
    const { result } = renderHook(() => useContactsSearchViewModel(""), { wrapper: Wrapper });

    expect(getMeAvatarUrl(result.current)).toBe(DEFAULT_AVATAR_TEST_URL);
  });
});
