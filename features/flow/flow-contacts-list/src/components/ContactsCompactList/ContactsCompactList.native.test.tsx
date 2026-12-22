import React, { type ReactNode } from "react";
import { render as renderWithoutI18n, screen, userEvent } from "@testing-library/react-native";
import { Provider } from "react-redux";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import {
  CHOSEN_AVATAR_TEST_URL,
  createAvatarTestStore,
  DEFAULT_AVATAR_TEST_URL,
} from "@features/platform-avatar/testing";
import {
  mockContact,
  mockContactAddress,
  mockContactWithAddress,
  mockContactWithMultipleAddresses,
  mockMeContact,
} from "@domain/entity-contact/schema.mock";
import type { Contact } from "@domain/entity-contact";
import { ContactsCompactList } from "../../index";

function renderWithAvatarFlag(ui: React.ReactElement, isEnabled: boolean) {
  const store = createAvatarTestStore({ isEnabled });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <ContactsI18nTestProvider>{children}</ContactsI18nTestProvider>
    </Provider>
  );

  return renderWithoutI18n(ui, { wrapper: Wrapper });
}

const render = (ui: React.ReactElement) => renderWithAvatarFlag(ui, true);

function createContacts(): readonly Contact[] {
  return [
    mockContact({ id: "contact-zero", name: "Zero" }),
    mockContactWithAddress({
      id: "contact-one",
      name: "One",
      addresses: [mockContactAddress({ id: "address-one", label: "Main wallet" })],
    }),
    mockContactWithMultipleAddresses({ id: "contact-many", name: "Many" }),
  ];
}

describe("ContactsCompactList", () => {
  it("should render supplied contacts with the appropriate address descriptions", () => {
    render(<ContactsCompactList contacts={createContacts()} onSelectContact={jest.fn()} />);

    expect(screen.getByText("Zero")).toBeVisible();
    expect(screen.getAllByText("contacts.addressCount")).toHaveLength(2);
    expect(screen.getByText("One")).toBeVisible();
    expect(screen.getByText("Main wallet")).toBeVisible();
    expect(screen.getByText("Many")).toBeVisible();
    expect(screen.getByTestId("contacts-avatar-contact-zero").props.size).toBe("md");
    expect(screen.getByTestId("contacts-compact-row-contact-zero").props.lx).toEqual({
      marginHorizontal: "-s8",
    });
    expect(screen.getAllByTestId(/^contacts-compact-row-/).map(row => row.props.testID)).toEqual([
      "contacts-compact-row-contact-zero",
      "contacts-compact-row-contact-one",
      "contacts-compact-row-contact-many",
    ]);
  });

  it("should suffix the me contact name with the me label", () => {
    render(
      <ContactsCompactList
        contacts={[
          mockContact({ id: "contact-me", name: "Alice", isMe: true }),
          mockContact({ id: "contact-bob", name: "Bob" }),
        ]}
        onSelectContact={jest.fn()}
      />,
    );

    expect(screen.getByText("Alice (Me)")).toBeVisible();
    expect(screen.getByTestId("contacts-avatar-contact-me").props.alt).toBe("Alice (Me)");
    expect(screen.getByText("Bob")).toBeVisible();
  });

  it("should render the chosen avatar for Me when the avatar flag is on", () => {
    renderWithAvatarFlag(
      <ContactsCompactList contacts={[mockMeContact()]} onSelectContact={jest.fn()} />,
      true,
    );

    expect(screen.getByTestId("contacts-avatar-contact-me").props.src).toBe(CHOSEN_AVATAR_TEST_URL);
  });

  it("should render the default avatar for Me when the avatar flag is off", () => {
    renderWithAvatarFlag(
      <ContactsCompactList contacts={[mockMeContact()]} onSelectContact={jest.fn()} />,
      false,
    );

    expect(screen.getByTestId("contacts-avatar-contact-me").props.src).toBe(
      DEFAULT_AVATAR_TEST_URL,
    );
  });

  it("should render only the first supplied contacts when maxContacts is set", () => {
    render(
      <ContactsCompactList
        contacts={createContacts()}
        maxContacts={2}
        onSelectContact={jest.fn()}
      />,
    );

    expect(screen.getByTestId("contacts-compact-row-contact-zero")).toBeVisible();
    expect(screen.getByTestId("contacts-compact-row-contact-one")).toBeVisible();
    expect(screen.queryByTestId("contacts-compact-row-contact-many")).toBeNull();
  });

  it("should render no rows when contacts are empty or maxContacts is zero", () => {
    const { rerender } = render(<ContactsCompactList contacts={[]} onSelectContact={jest.fn()} />);

    expect(screen.queryByTestId("contacts-compact-row-contact-zero")).toBeNull();

    rerender(
      <ContactsCompactList
        contacts={createContacts()}
        maxContacts={0}
        onSelectContact={jest.fn()}
      />,
    );

    expect(screen.queryByTestId("contacts-compact-row-contact-zero")).toBeNull();
  });

  it("should provide the selected contact to the consumer callback", async () => {
    const contacts = createContacts();
    const onSelectContact = jest.fn();
    const user = userEvent.setup();

    render(<ContactsCompactList contacts={contacts} onSelectContact={onSelectContact} />);

    await user.press(screen.getByTestId("contacts-compact-row-contact-one"));

    expect(onSelectContact).toHaveBeenCalledWith(contacts[1]);
  });
});
