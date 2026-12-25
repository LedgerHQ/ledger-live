import React from "react";
import { render as renderWithoutI18n, screen } from "@testing-library/react-native";
import { ContactsI18nTestProvider } from "../../testing/ContactsI18nTestProvider";
import { ContactIdSchema, DEFAULT_ME_CONTACT_ID } from "@domain/entity-contact";
import { getDefaultAvatarUrl } from "@features/platform-avatar";
import { ContactAvatar } from ".";

const render = (ui: React.ReactElement) =>
  renderWithoutI18n(ui, { wrapper: ContactsI18nTestProvider });

jest.mock("@ledgerhq/lumen-ui-rnative", () => ({
  Avatar: ({ testID, ...props }: { testID?: string }) => {
    const { View } = jest.requireActual<typeof import("react-native")>("react-native");
    return <View testID={testID} {...props} />;
  },
  useResolveAvatarColor: (contactId: string) => `avatar-color-${contactId}`,
}));

describe("ContactAvatar", () => {
  it("should pass the contact details to the Lumen avatar in the list", () => {
    const contactId = ContactIdSchema.parse("contact-elodie");

    render(<ContactAvatar isMe={false} contactId={contactId} name="élodie" />);

    const avatar = screen.getByTestId(`contacts-avatar-${contactId}`);

    expect(avatar).toBeVisible();
    expect(avatar).toHaveProp("size", "sm");
    expect(avatar).toHaveProp("alt", "élodie");
    expect(avatar).toHaveProp("fallbackText", "É");
    expect(avatar).toHaveProp("fallbackColor", `avatar-color-${contactId}`);
  });

  it("should pass the contact details to the Lumen avatar in the detail", () => {
    const contactId = ContactIdSchema.parse("contact-benoit");

    render(
      <ContactAvatar
        isMe={false}
        contactId={contactId}
        name="Benoit Jean"
        size="xl"
        testID="contacts-detail-avatar"
      />,
    );

    const avatar = screen.getByTestId("contacts-detail-avatar");

    expect(avatar).toBeVisible();
    expect(avatar).toHaveProp("size", "xl");
    expect(avatar).toHaveProp("alt", "Benoit Jean");
    expect(avatar).toHaveProp("fallbackText", "BJ");
    expect(avatar).toHaveProp("fallbackColor", `avatar-color-${contactId}`);
  });

  it.each(["xs", "md", "lg", "2xl"] as const)("should support the %s Lumen avatar size", size => {
    const contactId = ContactIdSchema.parse(`contact-${size}`);

    render(<ContactAvatar isMe={false} contactId={contactId} name="Benoit" size={size} />);

    expect(screen.getByTestId(`contacts-avatar-${contactId}`)).toHaveProp("size", size);
  });

  it("should render the chosen avatar for the Me contact", () => {
    const contactId = ContactIdSchema.parse(DEFAULT_ME_CONTACT_ID);
    const chosenUrl = "https://cdn.test/chosen.png";

    render(
      <ContactAvatar
        isMe
        contactId={contactId}
        name="My Wallet"
        size="xl"
        meAvatarUrl={chosenUrl}
        testID="contacts-detail-me-avatar"
      />,
    );

    const avatar = screen.getByTestId("contacts-detail-me-avatar");

    expect(avatar).toBeVisible();
    expect(avatar).toHaveProp("size", "xl");
    expect(avatar).toHaveProp("appearance", "thin");
    expect(avatar).toHaveProp("src", chosenUrl);
    expect(avatar).toHaveProp("alt", "My Wallet (Me)");
    expect(avatar.props).not.toHaveProperty("fallbackText");
  });

  it("should render the default avatar for the Me contact when no avatar is given", () => {
    const contactId = ContactIdSchema.parse(DEFAULT_ME_CONTACT_ID);

    render(<ContactAvatar isMe contactId={contactId} name="My Wallet" testID="me-avatar" />);

    expect(screen.getByTestId("me-avatar")).toHaveProp("src", getDefaultAvatarUrl());
  });

  it("should keep the initials of a saved contact when an avatar url is given", () => {
    const contactId = ContactIdSchema.parse("contact-elodie");

    render(
      <ContactAvatar
        isMe={false}
        contactId={contactId}
        name="élodie"
        meAvatarUrl="https://cdn.test/chosen.png"
      />,
    );

    const avatar = screen.getByTestId(`contacts-avatar-${contactId}`);

    expect(avatar).toHaveProp("fallbackText", "É");
    expect(avatar.props).not.toHaveProperty("src");
  });
});
