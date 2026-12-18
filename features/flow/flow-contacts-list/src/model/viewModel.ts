import type { Contact } from "@domain/entity-contact";
import { getContactInitial } from "@features/platform-contacts";
import type {
  ContactsSearchViewModel,
  ContactsListItem,
  EmptyContactsListViewModel,
  PopulatedContactsListViewModel,
} from "../types";
import { createContactsListSections } from "../utils";

export type GetContactDisplayName = (contact: Contact) => string;

function createContactsListItem(contact: Contact): ContactsListItem {
  return {
    contactId: contact.id,
    name: contact.name,
    isMe: contact.isMe,
    initial: getContactInitial(contact.name),
    addressCount: contact.addresses.length,
  };
}

function createSavedContactsListItems(contacts: readonly Contact[], normalizedQuery = "") {
  return contacts
    .filter(
      contact =>
        !contact.isMe &&
        (normalizedQuery.length === 0 || isContactNameMatching(contact, normalizedQuery)),
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .map(createContactsListItem);
}

function isContactNameMatching(contact: Contact, normalizedQuery: string): boolean {
  return contact.name.toLowerCase().includes(normalizedQuery);
}

function isMeContactMatching(
  me: Contact,
  normalizedQuery: string,
  getDisplayName: GetContactDisplayName,
): boolean {
  return (
    getDisplayName(me).toLowerCase().includes(normalizedQuery) ||
    me.name.toLowerCase().includes(normalizedQuery)
  );
}

export function createEmptyContactsListViewModel(
  me: Contact,
  meAvatarUrl?: string,
): EmptyContactsListViewModel {
  return {
    displayMode: "empty",
    me: createContactsListItem(me),
    meAvatarUrl,
  };
}

function createPopulatedContactsListViewModelFromSavedContacts(
  me: Contact,
  savedContacts: readonly ContactsListItem[],
  meAvatarUrl?: string,
): PopulatedContactsListViewModel {
  return {
    displayMode: "populated",
    me: createContactsListItem(me),
    meAvatarUrl,
    savedContacts,
    sections: createContactsListSections(savedContacts),
  };
}

export function createPopulatedContactsListViewModel(
  me: Contact,
  contacts: readonly Contact[],
  meAvatarUrl?: string,
): PopulatedContactsListViewModel {
  return createPopulatedContactsListViewModelFromSavedContacts(
    me,
    createSavedContactsListItems(contacts),
    meAvatarUrl,
  );
}

export function createContactsListViewModel(
  me: Contact,
  contacts: readonly Contact[],
  meAvatarUrl?: string,
): EmptyContactsListViewModel | PopulatedContactsListViewModel {
  const savedContacts = createSavedContactsListItems(contacts);

  if (savedContacts.length > 0) {
    return createPopulatedContactsListViewModelFromSavedContacts(me, savedContacts, meAvatarUrl);
  }

  return createEmptyContactsListViewModel(me, meAvatarUrl);
}

/** `getDisplayName` lets the query match what the user sees, e.g. "addresses" finds Me. */
export function createContactsSearchViewModel(
  me: Contact,
  contacts: readonly Contact[],
  query: string,
  getDisplayName: GetContactDisplayName,
  meAvatarUrl?: string,
): ContactsSearchViewModel {
  const normalizedQuery = query.trim().toLowerCase();

  if (normalizedQuery.length === 0) {
    return {
      status: "results",
      ...createPopulatedContactsListViewModel(me, contacts, meAvatarUrl),
    };
  }

  const savedContacts = createSavedContactsListItems(contacts, normalizedQuery);
  const matchingMe = isMeContactMatching(me, normalizedQuery, getDisplayName)
    ? createContactsListItem(me)
    : undefined;

  if (savedContacts.length === 0 && !matchingMe) {
    return {
      status: "no-results",
      displayMode: "empty",
      meAvatarUrl,
    };
  }

  return {
    status: "results",
    displayMode: "populated",
    ...(matchingMe ? { me: matchingMe } : {}),
    meAvatarUrl,
    savedContacts,
    sections: createContactsListSections(savedContacts),
  };
}
