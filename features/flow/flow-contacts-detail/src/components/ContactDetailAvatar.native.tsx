import React from "react";
import type { Contact } from "@domain/entity-contact";
import { ContactAvatar, type ContactAvatarProps } from "@features/platform-contacts";

type ContactDetailAvatarProps = Readonly<{
  contact: Contact;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
}>;

export function ContactDetailAvatar({
  contact,
  meAvatarUrl,
}: ContactDetailAvatarProps): React.JSX.Element {
  return (
    <ContactAvatar
      contactId={contact.id}
      name={contact.name}
      isMe={contact.isMe}
      meAvatarUrl={meAvatarUrl}
      size="xl"
      testID={contact.isMe ? "contacts-detail-me-avatar" : "contacts-detail-avatar"}
    />
  );
}
