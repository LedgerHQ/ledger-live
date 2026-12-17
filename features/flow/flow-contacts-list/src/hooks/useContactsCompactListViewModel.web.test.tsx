import { renderHook } from "@testing-library/react";
import { mockContact } from "@domain/entity-contact/schema.mock";
import { AvatarStoreTestProvider, CHOSEN_AVATAR_URL } from "../testing/AvatarStoreTestProvider";
import { useContactsCompactListViewModel } from "./useContactsCompactListViewModel";

describe("useContactsCompactListViewModel", () => {
  it("returns the avatar the user chose with the contacts to display", () => {
    const contacts = [mockContact({ id: "contact-ada", name: "Ada" }), mockContact()];
    const onSelectContact = jest.fn();

    const { result } = renderHook(
      () => useContactsCompactListViewModel({ contacts, maxContacts: 1, onSelectContact }),
      { wrapper: AvatarStoreTestProvider },
    );

    expect(result.current).toMatchObject({
      contacts: [contacts[0]],
      meAvatarUrl: CHOSEN_AVATAR_URL,
      onSelectContact,
    });
  });
});
