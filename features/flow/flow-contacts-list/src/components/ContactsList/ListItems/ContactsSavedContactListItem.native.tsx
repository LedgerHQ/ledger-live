import React from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-rnative";
import { ContactAvatar, useContactDisplayName } from "@features/platform-contacts";
import type { ContactsListItem } from "../../../types";

type ContactsSavedContactListItemProps = Readonly<{
  contact: ContactsListItem;
  meAvatarUrl?: string;
  addressCountLabel: string;
  onOpen: (contactId: ContactsListItem["contactId"]) => void;
}>;

export function ContactsSavedContactListItem({
  contact,
  meAvatarUrl,
  addressCountLabel,
  onOpen,
}: ContactsSavedContactListItemProps): React.JSX.Element {
  const getDisplayName = useContactDisplayName();

  return (
    <ListItem
      testID={`contacts-saved-contact-${contact.contactId}`}
      onPress={() => onOpen(contact.contactId)}
      density="expanded"
      lx={{ marginHorizontal: "-s8" }}
    >
      <ListItemLeading>
        <ContactAvatar
          contactId={contact.contactId}
          name={contact.name}
          isMe={contact.isMe}
          meAvatarUrl={meAvatarUrl}
          size="md"
        />
        <ListItemContent>
          <ListItemTitle testID={`contacts-saved-contact-${contact.contactId}-name`}>
            {getDisplayName(contact)}
          </ListItemTitle>
          <ListItemDescription testID={`contacts-saved-contact-${contact.contactId}-address-count`}>
            {addressCountLabel}
          </ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
    </ListItem>
  );
}
