import React from "react";
import { render as renderWithoutI18n, screen } from "@testing-library/react-native";
import { mockMeContact } from "@domain/entity-contact/schema.mock";
import { DEFAULT_AVATAR_TEST_URL } from "@features/platform-avatar/testing";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { createEmptyContactsListViewModel } from "./model/viewModel";
import type { ContactsPageViewModel } from "./types";
import { ContactsListView } from "./ContactsListView";

const CUSTOM_URL = "https://cdn.test/chosen.png";

const render = (ui: React.ReactElement) =>
  renderWithoutI18n(ui, { wrapper: ContactsI18nTestProvider });

function renderList(viewModel: ContactsPageViewModel) {
  return render(
    <ContactsListView
      viewModel={viewModel}
      searchQuery=""
      onSearchQueryChange={jest.fn()}
      onOpenContact={jest.fn()}
      onAddContact={jest.fn()}
      isLedgerSyncChecking={false}
    />,
  );
}

describe("ContactsListView (native)", () => {
  it("renders the Me avatar from the url of the view model", () => {
    renderList(createEmptyContactsListViewModel(mockMeContact(), CUSTOM_URL));

    expect(screen.getByTestId("contacts-me-avatar").props.src).toBe(CUSTOM_URL);
  });

  it("renders the default Me avatar when the view model has no url", () => {
    renderList(createEmptyContactsListViewModel(mockMeContact()));

    expect(screen.getByTestId("contacts-me-avatar").props.src).toBe(DEFAULT_AVATAR_TEST_URL);
  });
});
