import React from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-react";
import { ContactAvatar, useContactDisplayName } from "@features/platform-contacts";
import type { ContactsListItem } from "../../../types";

type ContactsSavedListItemProps = Readonly<{
  contact: ContactsListItem;
  meAvatarUrl?: string;
  formatAddressCount: (count: number) => string;
  onOpen: (contactId: ContactsListItem["contactId"]) => void;
}>;

export function ContactsSavedListItem({
  contact,
  meAvatarUrl,
  formatAddressCount,
  onOpen,
}: ContactsSavedListItemProps): React.ReactNode {
  const getDisplayName = useContactDisplayName();

  return (
    <ListItem
      onClick={() => onOpen(contact.contactId)}
      onPointerUp={event => event.currentTarget.blur()}
      data-testid={`contacts-saved-row-${contact.contactId}`}
    >
      <ListItemLeading>
        <ContactAvatar
          contactId={contact.contactId}
          name={contact.name}
          isMe={contact.isMe}
          meAvatarUrl={meAvatarUrl}
          size="md"
          ariaHidden
          testID={`contacts-saved-avatar-${contact.contactId}`}
        />
        <ListItemContent>
          <ListItemTitle data-testid={`contacts-saved-contact-${contact.contactId}-name`}>
            {getDisplayName(contact)}
          </ListItemTitle>
          <ListItemDescription
            data-testid={`contacts-saved-contact-${contact.contactId}-address-count`}
          >
            {formatAddressCount(contact.addressCount)}
          </ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
    </ListItem>
  );
}
