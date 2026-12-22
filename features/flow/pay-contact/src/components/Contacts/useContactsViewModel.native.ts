import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import { useMyAvatarUrl } from "@features/platform-avatar";
import {
  sortContactsByLastSentThenLastAdded,
  summarizeOutgoingOperationsByContact,
  useContacts,
} from "@features/platform-contacts";
import type { ContactsNativeProps } from "./Contacts";
import type { ContactsViewNativeProps } from "./ContactsView";

const MAX_CONTACTS_DISPLAYED = 8;

const EMPTY_OPERATIONS = [] as const;

export function useContactsViewModel({
  outgoingOperations = EMPTY_OPERATIONS,
  ...props
}: ContactsNativeProps): ContactsViewNativeProps {
  const { t } = useTranslation();
  const contacts = useContacts();
  const meAvatarUrl = useMyAvatarUrl();
  const sortedContacts = useMemo(() => {
    const summaries = summarizeOutgoingOperationsByContact(contacts, outgoingOperations);

    return sortContactsByLastSentThenLastAdded(contacts, summaries);
  }, [contacts, outgoingOperations]);

  const hasMore = sortedContacts.length > MAX_CONTACTS_DISPLAYED;
  const displayedContacts = useMemo(
    () => sortedContacts.slice(0, MAX_CONTACTS_DISPLAYED),
    [sortedContacts],
  );

  return {
    ...props,
    title: t("payTab.contacts.title"),
    payLabel: t("payTab.contacts.pay"),
    contacts: displayedContacts,
    meAvatarUrl,
    hasMore,
  };
}
