import { useMyAvatarUrl } from "@features/platform-avatar";
import { useContactsCompactListCopy } from "../../copy/useContactsCompactListCopy";
import type { ContactsCompactListProps } from "./ContactsCompactList.types";
import type { ContactsCompactListViewProps } from "./ContactsCompactListView.types";
import { getDisplayedCompactContacts } from "./utils/ContactsCompactList.utils";

export function useContactsCompactListViewModel({
  contacts,
  maxContacts,
  onSelectContact,
  testID,
}: ContactsCompactListProps): ContactsCompactListViewProps {
  const labels = useContactsCompactListCopy();
  const meAvatarUrl = useMyAvatarUrl();

  return {
    contacts: getDisplayedCompactContacts(contacts, maxContacts),
    labels,
    meAvatarUrl,
    onSelectContact,
    testID,
  };
}
