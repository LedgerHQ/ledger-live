import React from "react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockContact, mockMeContact } from "@domain/entity-contact/schema.mock";
import { createContactCreationPort } from "@features/flow-contacts-add-contact";
import { CHOSEN_AVATAR_TEST_URL, DEFAULT_AVATAR_TEST_URL } from "@features/platform-avatar/testing";
import { Contacts } from "../Contacts";
import {
  getStoredContacts,
  makeAddContactProps,
  makeContactsStore,
  renderAddresses,
  renderWithContacts,
} from "./shared";

function renderContacts(
  contacts: Parameters<typeof renderWithContacts>[0],
  addContact = makeAddContactProps(),
  store?: Parameters<typeof renderWithContacts>[2],
) {
  return renderWithContacts(
    contacts,
    <Contacts addContact={addContact} renderAddresses={renderAddresses} />,
    store,
  );
}

describe("Contacts (Web)", () => {
  it("should render Me as a payable contact and forward it when pressed", async () => {
    const user = userEvent.setup();
    const me = mockMeContact();
    const onContactPress = jest.fn();
    renderWithContacts(
      [me],
      <Contacts
        addContact={makeAddContactProps()}
        renderAddresses={renderAddresses}
        onContactPress={onContactPress}
      />,
    );

    expect(screen.queryByTestId("pay-contacts-empty-state")).not.toBeInTheDocument();
    expect(screen.getByTestId(`pay-contacts-tile-${me.id}`)).toBeVisible();
    await user.click(screen.getByTestId(`pay-contacts-tile-${me.id}`));
    expect(onContactPress).toHaveBeenCalledWith(me);
  });

  it("should open the add-contact dialog from the empty-state CTA", async () => {
    const user = userEvent.setup();
    renderContacts([]);

    expect(screen.queryByTestId("contacts-add-contact-dialog")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("pay-contacts-add-contact"));

    expect(screen.getByTestId("contacts-add-contact-dialog")).toBeVisible();
  });

  it("should not open the dialog when the injected gate refuses", async () => {
    const user = userEvent.setup();
    const onRequestAddContact = jest.fn();
    renderContacts([], makeAddContactProps({ onRequestAddContact }));

    await user.click(screen.getByTestId("pay-contacts-add-contact"));

    expect(onRequestAddContact).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("contacts-add-contact-dialog")).not.toBeInTheDocument();
  });

  it("should save a contact from the dialog and persist it to the store", async () => {
    const user = userEvent.setup();
    const store = makeContactsStore([]);
    const addContact = makeAddContactProps({
      contactCreation: createContactCreationPort({
        dispatch: store.dispatch,
        generateId: () => "coinbase-1",
      }),
    });
    renderContacts([], addContact, store);

    await user.click(screen.getByTestId("pay-contacts-add-contact"));
    await user.type(screen.getByTestId("contacts-add-contact-name-input"), "Coinbase 1");

    const save = screen.getByTestId("contacts-add-contact-save");
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);

    await waitFor(() => {
      expect(screen.queryByTestId("contacts-add-contact-dialog")).not.toBeInTheDocument();
    });
    expect(getStoredContacts(store).some(contact => contact.name === "Coinbase 1")).toBe(true);
  });

  it("should list saved contacts when they exist", () => {
    const me = mockMeContact();
    renderContacts([me, mockContact({ id: "contact-ada", name: "Ada" })]);

    expect(screen.queryByTestId("pay-contacts-empty-state")).not.toBeInTheDocument();
    expect(screen.getByTestId(`pay-contacts-tile-${me.id}`)).toBeVisible();
    expect(screen.getByTestId("pay-contacts-tile-contact-ada")).toBeVisible();
  });

  it("should resolve its copy from the mounted i18n provider, not from props", () => {
    renderWithContacts(
      [],
      <Contacts addContact={makeAddContactProps()} renderAddresses={renderAddresses} />,
      undefined,
      { en: { translation: { payTab: { contacts: { empty: { info: "Aucun contact" } } } } } },
    );

    expect(screen.getByText("Aucun contact")).toBeVisible();
  });

  it("should render the chosen avatar for Me when the avatar flag is on", () => {
    renderContacts([mockMeContact()]);

    expect(screen.getByTestId("contacts-avatar-contact-me")).toHaveAttribute(
      "src",
      CHOSEN_AVATAR_TEST_URL,
    );
  });

  it("should render the default avatar for Me when the avatar flag is off", () => {
    renderContacts(
      [mockMeContact()],
      makeAddContactProps(),
      makeContactsStore([mockMeContact()], { isAvatarEnabled: false }),
    );

    expect(screen.getByTestId("contacts-avatar-contact-me")).toHaveAttribute(
      "src",
      DEFAULT_AVATAR_TEST_URL,
    );
  });
});
