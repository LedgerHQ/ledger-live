import { useMemo } from "react";
import { useMyAvatarUrl } from "@features/platform-avatar";
import {
  useContactDisplayName,
  useContacts,
  useContactsMeContact,
} from "@features/platform-contacts";
import { createContactsListViewModel, createContactsSearchViewModel } from "../model/viewModel";
import type { ContactsListViewModel, ContactsSearchViewModel } from "../types";

export function useContactsSearchViewModel(
  query: string,
): ContactsListViewModel | ContactsSearchViewModel {
  const contacts = useContacts();
  const meContact = useContactsMeContact();
  const getDisplayName = useContactDisplayName();
  const meAvatarUrl = useMyAvatarUrl();

  return useMemo(() => {
    if (query.trim().length === 0) {
      return createContactsListViewModel(meContact, contacts, meAvatarUrl);
    }

    return createContactsSearchViewModel(meContact, contacts, query, getDisplayName, meAvatarUrl);
  }, [contacts, getDisplayName, meAvatarUrl, meContact, query]);
}
