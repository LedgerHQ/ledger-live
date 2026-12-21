import { useMyAvatarUrl } from "@features/platform-avatar";
import { useContactsCompactListCopy } from "../copy/useContactsCompactListCopy";
import type {
  ContactsCompactListProps,
  ContactsCompactListViewProps,
} from "../components/ContactsCompactList/ContactsCompactList.types";
import { getDisplayedCompactContacts } from "../components/ContactsCompactList/utils/ContactsCompactList.utils";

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
