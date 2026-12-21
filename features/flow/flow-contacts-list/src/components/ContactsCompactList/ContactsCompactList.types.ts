import type { Contact } from "@domain/entity-contact";
import type { ContactsCompactListLabels } from "../../types";

export type ContactsCompactListProps = Readonly<{
  contacts: readonly Contact[];
  maxContacts?: number;
  onSelectContact: (contact: Contact) => void;
  testID?: string;
}>;

export type ContactsCompactListViewProps = Readonly<{
  contacts: readonly Contact[];
  labels: ContactsCompactListLabels;
  meAvatarUrl?: string;
  onSelectContact: (contact: Contact) => void;
  testID?: string;
}>;
