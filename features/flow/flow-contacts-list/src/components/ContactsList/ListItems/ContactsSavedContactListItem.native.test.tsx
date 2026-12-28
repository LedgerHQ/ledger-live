import React from "react";
import { render as renderWithoutI18n, screen, userEvent } from "@testing-library/react-native";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { ContactIdSchema } from "@domain/entity-contact";
import { ContactsSavedContactListItem } from "./ContactsSavedContactListItem";

const render = (ui: React.ReactElement) =>
  renderWithoutI18n(ui, { wrapper: ContactsI18nTestProvider });

describe("ContactsSavedContactListItem", () => {
  it("should render a 48px avatar for a saved contact", () => {
    const contactId = ContactIdSchema.parse("contact-ada");

    render(
      <ContactsSavedContactListItem
        contact={{
          contactId,
          name: "Ada",
          isMe: false,
          initial: "A",
          addressCount: 2,
          meAvatarUrl: "https://cdn.test/me.png",
        }}
        addressCountLabel="2 addresses"
        onOpen={jest.fn()}
      />,
    );

    expect(screen.getByTestId(`contacts-avatar-${contactId}`).props.size).toBe("md");
  });

  it("should open the saved contact when its row is pressed", async () => {
    const contactId = ContactIdSchema.parse("contact-ada");
    const onOpen = jest.fn();
    const user = userEvent.setup();

    render(
      <ContactsSavedContactListItem
        contact={{
          contactId,
          name: "Ada",
          isMe: false,
          initial: "A",
          addressCount: 2,
          meAvatarUrl: "https://cdn.test/me.png",
        }}
        addressCountLabel="2 addresses"
        onOpen={onOpen}
      />,
    );

    await user.press(screen.getByTestId(`contacts-saved-contact-${contactId}`));

    expect(onOpen).toHaveBeenCalledWith(contactId);
  });
});
