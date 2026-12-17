import React from "react";
import { SearchInput, SectionHeader, SectionHeaderTitle } from "@ledgerhq/lumen-ui-react";
import {
  isContactsSearchNoResultsViewModel,
  isPopulatedContactsListViewModel,
  type ContactsListViewLabels,
} from "../../types";
import type { ContactsListViewProps } from "../../ContactsListView";
import { ContactsAddContactListItem } from "./ListItems/ContactsAddContactListItem";
import { ContactsMeListItem } from "./ListItems/ContactsMeListItem";
import { ContactsSavedListItem } from "./ListItems/ContactsSavedListItem";
import { ContactsSearchNoResults } from "./Search/ContactsSearchNoResults";

type ContactsListProps = Pick<
  ContactsListViewProps,
  | "viewModel"
  | "searchQuery"
  | "onSearchInputChange"
  | "onOpenMe"
  | "onOpenContact"
  | "onAddContact"
> &
  Readonly<{
    labels: ContactsListViewLabels;
  }>;

export function ContactsList({
  viewModel,
  labels,
  searchQuery,
  onSearchInputChange,
  onOpenMe,
  onOpenContact,
  onAddContact,
}: ContactsListProps): React.ReactNode {
  const savedContactSections = isPopulatedContactsListViewModel(viewModel)
    ? viewModel.sections
    : [];
  const showNoResults = isContactsSearchNoResultsViewModel(viewModel);
  const showAddContact = !showNoResults;
  const me = "me" in viewModel ? viewModel.me : undefined;
  const { meAvatarUrl } = viewModel;

  let savedContactsContent: React.ReactNode = null;
  if (showNoResults) {
    savedContactsContent = <ContactsSearchNoResults message={labels.searchNoResults} />;
  } else if (savedContactSections.length > 0) {
    savedContactsContent = (
      <div className="flex flex-col gap-16">
        {savedContactSections.map(section => (
          <div
            key={section.title}
            className="flex flex-col gap-8"
            data-testid={`contacts-section-${section.title}`}
          >
            <SectionHeader appearance="plain">
              <SectionHeaderTitle>{section.title}</SectionHeaderTitle>
            </SectionHeader>
            <div className="flex flex-col">
              {section.data.map(contact => (
                <ContactsSavedListItem
                  key={contact.contactId}
                  contact={contact}
                  meAvatarUrl={meAvatarUrl}
                  formatAddressCount={labels.formatAddressCount}
                  onOpen={onOpenContact}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-16" data-testid="contacts-list">
      <div className="flex shrink-0 flex-col gap-8">
        <SearchInput
          value={searchQuery}
          placeholder={labels.searchPlaceholder}
          aria-label={labels.searchPlaceholder}
          data-testid="contacts-list-search"
          onChange={onSearchInputChange}
        />
        {me ? (
          <ContactsMeListItem
            contact={me}
            meAvatarUrl={meAvatarUrl}
            formatAddressCount={labels.formatAddressCount}
            onOpen={onOpenMe}
          />
        ) : null}
      </div>
      <div
        className="min-h-0 flex-1 overflow-auto scrollbar-custom [scrollbar-gutter:auto]"
        data-testid="contacts-list-scroll"
      >
        <div className="flex flex-col gap-16">
          {savedContactsContent}
          {showAddContact ? (
            <ContactsAddContactListItem label={labels.addContact} onAddContact={onAddContact} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
