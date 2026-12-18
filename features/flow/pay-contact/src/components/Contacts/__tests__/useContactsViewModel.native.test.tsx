import React, { type ReactNode } from "react";
import { renderHook } from "@testing-library/react-native";
import { Provider } from "react-redux";
import { mockMeContact } from "@domain/entity-contact/schema.mock";
import { I18nTestProvider } from "@shared/i18n/testing";
import { CHOSEN_AVATAR_URL } from "../../../__tests__/avatarState";
import { useContactsViewModel } from "../useContactsViewModel";
import { CONTACTS_RESOURCES, makeContactsProps, makeContactsStore } from "./shared";

function renderViewModel(avatar: Parameters<typeof makeContactsStore>[1]) {
  const store = makeContactsStore([mockMeContact()], avatar);

  return renderHook(() => useContactsViewModel(makeContactsProps()), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>
        <I18nTestProvider resources={CONTACTS_RESOURCES}>{children}</I18nTestProvider>
      </Provider>
    ),
  });
}

describe("useContactsViewModel (Native)", () => {
  it("should expose the chosen avatar url when the avatar flag is on", () => {
    const { result } = renderViewModel({ isEnabled: true });

    expect(result.current.meAvatarUrl).toBe(CHOSEN_AVATAR_URL);
  });

  it("should not expose the chosen avatar url when the avatar flag is off", () => {
    const { result } = renderViewModel({ isEnabled: false });

    expect(result.current.meAvatarUrl).not.toBe(CHOSEN_AVATAR_URL);
  });
});
