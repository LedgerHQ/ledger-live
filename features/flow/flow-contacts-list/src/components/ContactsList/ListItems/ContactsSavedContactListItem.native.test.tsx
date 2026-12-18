import React from "react";
import { render as renderWithoutI18n, screen, userEvent } from "@testing-library/react-native";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { ContactIdSchema } from "@domain/entity-contact";
import { ContactsSavedContactListItem } from "./ContactsSavedContactListItem";

const ME_AVATAR_URL = "https://cdn.test/me.png";

const render = (ui: React.ReactElement) =>
  renderWithoutI18n(ui, { wrapper: ContactsI18nTestProvider });

describe("ContactsSavedContactListItem", () => {
  it("should render a 48px avatar for a saved contact", () => {
    const contactId = ContactIdSchema.parse("contact-ada");

    render(
      <ContactsSavedContactListItem
        contact={{ contactId, name: "Ada", isMe: false, initial: "A", addressCount: 2 }}
        meAvatarUrl={ME_AVATAR_URL}
        addressCountLabel="2 addresses"
        onOpen={jest.fn()}
      />,
    );

    expect(screen.getByTestId(`contacts-avatar-${contactId}`).props.size).toBe("md");
  });

  it("should show the avatar the user chose when the contact is Me", () => {
    const contactId = ContactIdSchema.parse("contact-me");

    render(
      <ContactsSavedContactListItem
        contact={{ contactId, name: "Me", isMe: true, initial: "M", addressCount: 1 }}
        meAvatarUrl={ME_AVATAR_URL}
        addressCountLabel="1 address"
        onOpen={jest.fn()}
      />,
    );

    expect(screen.getByTestId(`contacts-avatar-${contactId}`)).toHaveProp("src", ME_AVATAR_URL);
  });

  it("should open the saved contact when its row is pressed", async () => {
    const contactId = ContactIdSchema.parse("contact-ada");
    const onOpen = jest.fn();
    const user = userEvent.setup();

    render(
      <ContactsSavedContactListItem
        contact={{ contactId, name: "Ada", isMe: false, initial: "A", addressCount: 2 }}
        meAvatarUrl={ME_AVATAR_URL}
        addressCountLabel="2 addresses"
        onOpen={onOpen}
      />,
    );

    await user.press(screen.getByTestId(`contacts-saved-contact-${contactId}`));

    expect(onOpen).toHaveBeenCalledWith(contactId);
  });
});
