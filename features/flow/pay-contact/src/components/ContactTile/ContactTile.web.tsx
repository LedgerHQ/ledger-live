import React from "react";
import {
  IconButton,
  TableCell,
  TableCellContent,
  TableCellItem,
  TableRow,
} from "@ledgerhq/lumen-ui-react";
import { Telegram } from "@ledgerhq/lumen-ui-react/symbols";
import { ContactAvatar, type ContactAvatarProps } from "@features/platform-contacts";
import { ContactMoreMenu } from "../ContactMoreMenu/ContactMoreMenu";
import { ContactName } from "./ContactName";
import { usePayContactDisplayName } from "./usePayContactDisplayName";
import type { Contact } from "@domain/entity-contact";
import type { ContactsTableLabels } from "../../types";

type ContactTileProps = Readonly<{
  contact: Contact;
  transactionCount: number;
  labels: ContactsTableLabels;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  renderAddresses: (addresses: Contact["addresses"]) => React.ReactNode;
  onContactPress?: (contact: Contact) => void;
  onViewContact?: (contact: Contact) => void;
  onViewTransactions?: (contact: Contact) => void;
}>;

export function ContactTile({
  contact,
  transactionCount,
  labels,
  meAvatarUrl,
  renderAddresses,
  onContactPress,
  onViewContact,
  onViewTransactions,
}: ContactTileProps) {
  const getDisplayName = usePayContactDisplayName();

  return (
    <TableRow
      clickable={Boolean(onContactPress)}
      onClick={onContactPress ? () => onContactPress(contact) : undefined}
      data-testid={`pay-contacts-tile-${contact.id}`}
    >
      <TableCell>
        <TableCellItem>
          <div className="shrink-0">
            <ContactAvatar
              contactId={contact.id}
              name={contact.name}
              isMe={contact.isMe}
              meAvatarUrl={meAvatarUrl}
              size="sm"
              ariaHidden
            />
          </div>
          <TableCellContent>
            <ContactName name={getDisplayName(contact)} />
          </TableCellContent>
        </TableCellItem>
      </TableCell>
      <TableCell align="end" hideBelow="xl">
        {renderAddresses(contact.addresses)}
      </TableCell>
      <TableCell align="end" hideBelow="xl">
        {labels.formatTransactionCount(transactionCount)}
      </TableCell>
      <TableCell align="end">
        <div
          className="flex items-center justify-end gap-8"
          onClick={e => e.stopPropagation()}
          role="presentation"
        >
          <IconButton
            appearance="gray"
            size="sm"
            icon={Telegram}
            aria-label={labels.payAction}
            disabled={!onContactPress}
            onClick={() => onContactPress?.(contact)}
            data-testid={`pay-contacts-pay-action-${contact.id}`}
          />
          <ContactMoreMenu
            contact={contact}
            labels={labels}
            onViewContact={onViewContact}
            onViewTransactions={onViewTransactions}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}
