import React, { useCallback } from "react";
import { Tile, TileContent, TileDescription } from "@ledgerhq/lumen-ui-rnative";
import { ContactAvatar, type ContactAvatarProps } from "@features/platform-contacts";
import { usePayContactDisplayName } from "./usePayContactDisplayName";
import type { Contact } from "@domain/entity-contact";

type ContactTileProps = Readonly<{
  contact: Contact;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  onPress?: (contact: Contact) => void;
}>;

export function ContactTile({
  contact,
  meAvatarUrl,
  onPress,
}: ContactTileProps): React.JSX.Element {
  const handlePress = useCallback(() => onPress?.(contact), [contact, onPress]);
  const getDisplayName = usePayContactDisplayName();

  return (
    <Tile
      onPress={onPress ? handlePress : undefined}
      lx={{ width: "s96", flexGrow: 1, marginLeft: "-s8" }}
      testID={`pay-contacts-tile-${contact.id}`}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={getDisplayName(contact)}
    >
      <ContactAvatar
        contactId={contact.id}
        name={contact.name}
        isMe={contact.isMe}
        meAvatarUrl={meAvatarUrl}
        size="lg"
      />
      <TileContent>
        <TileDescription>{getDisplayName(contact)}</TileDescription>
      </TileContent>
    </Tile>
  );
}
