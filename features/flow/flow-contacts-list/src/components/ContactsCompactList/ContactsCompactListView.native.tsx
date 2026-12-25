import React from "react";
import type { Contact } from "@domain/entity-contact";
import {
  Box,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-rnative";
import {
  ContactAvatar,
  useContactDisplayName,
  type ContactAvatarProps,
} from "@features/platform-contacts";
import type { ContactsCompactListLabels } from "../../types";
import type { ContactsCompactListViewProps } from "./ContactsCompactListView.types";
import { getCompactContactAddressDescription } from "./utils/ContactsCompactList.utils";

type ContactsCompactRowProps = Readonly<{
  contact: Contact;
  labels: ContactsCompactListLabels;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  onSelectContact: (contact: Contact) => void;
}>;

function ContactsCompactRow({
  contact,
  labels,
  meAvatarUrl,
  onSelectContact,
}: ContactsCompactRowProps): React.JSX.Element {
  const getDisplayName = useContactDisplayName();

  return (
    <ListItem
      testID={`contacts-compact-row-${contact.id}`}
      onPress={() => onSelectContact(contact)}
      density="expanded"
      lx={{ marginHorizontal: "-s8" }}
    >
      <ListItemLeading>
        <ContactAvatar
          contactId={contact.id}
          name={contact.name}
          isMe={contact.isMe}
          meAvatarUrl={meAvatarUrl}
          size="md"
        />
        <ListItemContent>
          <ListItemTitle>{getDisplayName(contact)}</ListItemTitle>
          <ListItemDescription>
            {getCompactContactAddressDescription(contact, labels)}
          </ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
    </ListItem>
  );
}

export function ContactsCompactListView({
  contacts,
  labels,
  meAvatarUrl,
  onSelectContact,
  testID,
}: ContactsCompactListViewProps): React.JSX.Element {
  return (
    <Box testID={testID}>
      {contacts.map(contact => (
        <ContactsCompactRow
          key={contact.id}
          contact={contact}
          labels={labels}
          meAvatarUrl={meAvatarUrl}
          onSelectContact={onSelectContact}
        />
      ))}
    </Box>
  );
}
