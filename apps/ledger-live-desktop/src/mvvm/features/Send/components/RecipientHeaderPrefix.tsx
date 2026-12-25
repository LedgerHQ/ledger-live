import React from "react";
import { ContactAvatar, type ContactAvatarProps } from "@features/platform-contacts";
import type { RecipientHeaderContact } from "@ledgerhq/live-common/flows/send/recipient/utils/getRecipientHeaderPresentation";
import type { ContactId } from "@domain/entity-contact";

type RecipientHeaderPrefixProps = Readonly<{
  contact: RecipientHeaderContact | undefined;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  children: React.ReactNode;
}>;

export function RecipientHeaderPrefix({
  contact,
  meAvatarUrl,
  children,
}: RecipientHeaderPrefixProps) {
  return (
    <span className="flex items-center gap-8">
      {children}
      {contact && (
        <ContactAvatar
          contactId={contact.id as ContactId}
          name={contact.name}
          isMe={contact.isMe}
          meAvatarUrl={meAvatarUrl}
          size="xs"
          ariaHidden
          testID="send-recipient-contact-avatar"
        />
      )}
    </span>
  );
}
