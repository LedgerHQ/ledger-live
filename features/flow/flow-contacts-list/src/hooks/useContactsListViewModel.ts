import { useMemo } from "react";
import { useMyAvatarUrl } from "@features/platform-avatar";
import { useContacts, useContactsMeContact } from "@features/platform-contacts";
import { createContactsListViewModel } from "../model/viewModel";
import type { ContactsListViewModel } from "../types";

export function useContactsListViewModel(): ContactsListViewModel {
  const meContact = useContactsMeContact();
  const contacts = useContacts();
  const meAvatarUrl = useMyAvatarUrl();

  return useMemo(
    () => createContactsListViewModel(meContact, contacts, meAvatarUrl),
    [contacts, meAvatarUrl, meContact],
  );
}
