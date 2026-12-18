import React from "react";
import { fireEvent, render as renderWithoutI18n, screen } from "@testing-library/react";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import type { Contact, ContactId } from "@domain/entity-contact";
import { mockMeContact, mockPopulatedContacts } from "@domain/entity-contact/schema.mock";
import type { ContactsPageViewModel } from "./types";
import {
  createContactsSearchViewModel,
  createEmptyContactsListViewModel,
  createPopulatedContactsListViewModel,
} from "./model/viewModel";
import { ContactsListView } from "./ContactsListView";

const render = (ui: React.ReactElement) =>
  renderWithoutI18n(ui, { wrapper: ContactsI18nTestProvider });

const ME_AVATAR_URL = "https://cdn.test/me.png";

const getDisplayName = (contact: Contact) => contact.name;

type RenderContactsPageOptions = Readonly<{
  viewModel?: ContactsPageViewModel;
  isLedgerSyncChecking?: boolean;
  isFeatureIntroductionOpen?: boolean;
  onCompleteFeatureIntroduction?: () => void;
  isIntroductionOpen?: boolean;
  onDismissIntroduction?: () => void;
  onOpenMe?: (contactId: ContactId) => void;
  onOpenContact?: (contactId: ContactId) => void;
  onAddContact?: () => void;
  searchQuery?: string;
  onSearchInputChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}>;

function renderContactsPage({
  viewModel = createEmptyContactsListViewModel(mockMeContact(), ME_AVATAR_URL),
  isLedgerSyncChecking = false,
  isFeatureIntroductionOpen = false,
  onCompleteFeatureIntroduction = jest.fn(),
  isIntroductionOpen = false,
  onDismissIntroduction = jest.fn(),
  onOpenMe = jest.fn(),
  onOpenContact = jest.fn(),
  onAddContact = jest.fn(),
  searchQuery = "",
  onSearchInputChange = jest.fn(),
}: RenderContactsPageOptions = {}) {
  render(
    <ContactsListView
      viewModel={viewModel}
      onOpenMe={onOpenMe}
      onOpenContact={onOpenContact}
      onAddContact={onAddContact}
      searchQuery={searchQuery}
      onSearchInputChange={onSearchInputChange}
      isLedgerSyncChecking={isLedgerSyncChecking}
      featureIntroduction={
        isFeatureIntroductionOpen ? (
          <div>
            <p>Introducing Contacts</p>
            <button onClick={onCompleteFeatureIntroduction}>Try contacts</button>
          </div>
        ) : undefined
      }
      ledgerSyncIntroduction={
        isIntroductionOpen ? (
          <div>
            <p>
              Your contacts are end-to-end encrypted with your Ledger and synced across your
              devices, only you can unlock them.
            </p>
            <button onClick={onDismissIntroduction}>Got it</button>
          </div>
        ) : undefined
      }
    />,
  );

  return {
    onCompleteFeatureIntroduction,
    onDismissIntroduction,
    onOpenMe,
    onOpenContact,
    onAddContact,
    onSearchInputChange,
  };
}

describe("ContactsPage", () => {
  it("renders the empty contacts list inside the page", () => {
    renderContactsPage();

    const pageLayout = screen.getByTestId("contacts-page-layout");
    const contactsList = screen.getByTestId("contacts-list");

    expect(pageLayout).toBeVisible();
    expect(screen.getByTestId("contacts-list-pane")).toBeVisible();
    expect(screen.getByTestId("contacts-detail-pane").childElementCount).toBe(0);
    expect(contactsList).toBeVisible();
    expect(pageLayout).toHaveTextContent("contacts.title");
    expect(contactsList).toHaveTextContent("Me");
    expect(contactsList).toHaveTextContent("contacts.addressCount");
    expect(contactsList).toHaveTextContent("contacts.addContact");
    expect(screen.queryByTestId("contacts-section-A")).not.toBeInTheDocument();
  });

  it("renders saved contacts in alphabetical sections", () => {
    const contacts = mockPopulatedContacts();
    const me = contacts.find(contact => contact.isMe) ?? mockMeContact();

    renderContactsPage({
      viewModel: createPopulatedContactsListViewModel(me, contacts, ME_AVATAR_URL),
    });

    const contactsList = screen.getByTestId("contacts-list");

    expect(screen.getByTestId("contacts-section-A")).toBeVisible();
    expect(screen.getByTestId("contacts-section-B")).toBeVisible();
    expect(screen.getByTestId("contacts-section-C")).toBeVisible();
    expect(screen.getByTestId("contacts-section-D")).toBeVisible();
    expect(screen.getByTestId("contacts-section-O")).toBeVisible();
    expect(contactsList).toHaveTextContent("Ada");
    expect(contactsList).toHaveTextContent("contacts.addressCount");
    expect(contactsList).toHaveTextContent("Ben");
    expect(contactsList).toHaveTextContent("Charlie");
    expect(contactsList).toHaveTextContent("Diana");
    expect(contactsList).toHaveTextContent("Olive");
    expect(screen.getByTestId("contacts-saved-avatar-contact-ada")).toHaveTextContent("A");
    expect(contactsList).toHaveTextContent("contacts.addContact");
  });

  it("renders the avatar the user chose on the Me row only", () => {
    const contacts = mockPopulatedContacts();
    const me = contacts.find(contact => contact.isMe) ?? mockMeContact();

    renderContactsPage({
      viewModel: createPopulatedContactsListViewModel(me, contacts, ME_AVATAR_URL),
    });

    expect(screen.getByTestId("contacts-me-avatar")).toHaveAttribute("src", ME_AVATAR_URL);
    expect(screen.getByTestId("contacts-saved-avatar-contact-ada")).not.toHaveAttribute("src");
  });

  it("renders the add contact row as the last item in the scrollable contacts list", () => {
    const contacts = mockPopulatedContacts();
    const me = contacts.find(contact => contact.isMe) ?? mockMeContact();

    renderContactsPage({
      viewModel: createPopulatedContactsListViewModel(me, contacts, ME_AVATAR_URL),
    });

    const scrollContainer = screen.getByTestId("contacts-list-scroll");
    const addContactRow = screen.getByTestId("contacts-add-contact");

    expect(scrollContainer).toContainElement(screen.getByTestId("contacts-section-A"));
    expect(scrollContainer).toContainElement(addContactRow);
    expect(addContactRow.compareDocumentPosition(screen.getByTestId("contacts-section-O"))).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );
  });

  it("keeps the Contacts page visible while Ledger Sync is checking", () => {
    renderContactsPage({ isLedgerSyncChecking: true });

    expect(screen.getByTestId("contacts-page-layout")).toBeVisible();
    expect(screen.getByTestId("contacts-list")).toBeVisible();
    expect(screen.getByTestId("contacts-detail-pane")).toBeVisible();
    expect(screen.getByTestId("contacts-ledger-sync-list-loading")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByTestId("contacts-ledger-sync-detail-loading")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("calls onComplete when Try contacts is pressed", () => {
    const onCompleteFeatureIntroduction = jest.fn();

    renderContactsPage({
      isFeatureIntroductionOpen: true,
      onCompleteFeatureIntroduction,
    });

    fireEvent.click(screen.getByText("Try contacts"));

    expect(onCompleteFeatureIntroduction).toHaveBeenCalledTimes(1);
  });

  it("shows the Ledger Sync introduction over the Contacts page and dismisses it", () => {
    const onDismissIntroduction = jest.fn();

    renderContactsPage({
      isIntroductionOpen: true,
      onDismissIntroduction,
    });

    expect(screen.getByTestId("contacts-list")).toBeVisible();
    expect(
      screen.getByText(
        "Your contacts are end-to-end encrypted with your Ledger and synced across your devices, only you can unlock them.",
      ),
    ).toBeVisible();

    fireEvent.click(screen.getByText("Got it"));

    expect(onDismissIntroduction).toHaveBeenCalledTimes(1);
  });

  it("updates the search input and delegates query changes", () => {
    const onSearchInputChange = jest.fn();

    renderContactsPage({ onSearchInputChange });

    fireEvent.change(screen.getByTestId("contacts-list-search"), {
      target: { value: "Ben" },
    });

    expect(onSearchInputChange).toHaveBeenCalledTimes(1);
  });

  it("renders matching search results", () => {
    const contacts = mockPopulatedContacts();
    const me = contacts.find(contact => contact.isMe) ?? mockMeContact();

    render(
      <ContactsListView
        viewModel={createContactsSearchViewModel(
          me,
          contacts,
          "ben",
          getDisplayName,
          ME_AVATAR_URL,
        )}
        onOpenMe={jest.fn()}
        onOpenContact={jest.fn()}
        onAddContact={jest.fn()}
        searchQuery="ben"
        onSearchInputChange={jest.fn()}
        isLedgerSyncChecking={false}
      />,
    );

    const contactsList = screen.getByTestId("contacts-list");

    expect(contactsList).toHaveTextContent("Ben");
    expect(contactsList).not.toHaveTextContent("Ada");
    expect(screen.queryByTestId("contacts-search-no-results")).not.toBeInTheDocument();
  });

  it("renders the no-results state when the search query has no match", () => {
    const contacts = mockPopulatedContacts();
    const me = contacts.find(contact => contact.isMe) ?? mockMeContact();

    render(
      <ContactsListView
        viewModel={createContactsSearchViewModel(
          me,
          contacts,
          "unknown",
          getDisplayName,
          ME_AVATAR_URL,
        )}
        onOpenMe={jest.fn()}
        onOpenContact={jest.fn()}
        onAddContact={jest.fn()}
        searchQuery="unknown"
        onSearchInputChange={jest.fn()}
        isLedgerSyncChecking={false}
      />,
    );

    const contactsList = screen.getByTestId("contacts-list");

    expect(screen.getByTestId("contacts-search-no-results")).toBeVisible();
    expect(screen.getByText("contacts.searchNoResults")).toBeVisible();
    expect(contactsList).not.toHaveTextContent("Ben");
    expect(screen.queryByTestId("contacts-add-contact")).not.toBeInTheDocument();
    expect(screen.queryByTestId("contacts-add-contact-header")).not.toBeInTheDocument();
  });
});
