import type { Contact } from "@domain/entity-contact";
import type { ContactsCompactListLabels } from "../../types";
import type { ContactAvatarProps } from "@features/platform-contacts";

export type ContactsCompactListViewProps = Readonly<{
  contacts: readonly Contact[];
  labels: ContactsCompactListLabels;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  onSelectContact: (contact: Contact) => void;
  testID?: string;
}>;
