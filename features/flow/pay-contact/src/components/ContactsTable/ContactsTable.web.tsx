import React from "react";
import {
  Table,
  TableBody,
  TableCol,
  TableColGroup,
  TableHeader,
  TableHeaderCell,
  TableHeaderRow,
  TableRoot,
} from "@ledgerhq/lumen-ui-react";
import { ContactTile } from "../ContactTile/ContactTile";
import type { ContactsViewProps } from "../Contacts/ContactsView";

type ContactsTableProps = Pick<
  ContactsViewProps,
  | "rows"
  | "labels"
  | "meAvatarUrl"
  | "renderAddresses"
  | "onContactPress"
  | "onViewContact"
  | "onViewTransactions"
>;

export function ContactsTable({
  rows,
  labels,
  meAvatarUrl,
  renderAddresses,
  onContactPress,
  onViewContact,
  onViewTransactions,
}: ContactsTableProps) {
  return (
    <TableRoot appearance="plain" data-testid="pay-contacts-list">
      <Table>
        <TableColGroup>
          <TableCol />
          <TableCol hideBelow="xl" />
          <TableCol hideBelow="xl" />
          <TableCol />
        </TableColGroup>
        <TableHeader>
          <TableHeaderRow>
            <TableHeaderCell>{labels.name}</TableHeaderCell>
            <TableHeaderCell align="end" hideBelow="xl">
              {labels.addresses}
            </TableHeaderCell>
            <TableHeaderCell align="end" hideBelow="xl">
              {labels.transactions}
            </TableHeaderCell>
            <TableHeaderCell align="end" />
          </TableHeaderRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ contact, transactionCount }) => (
            <ContactTile
              key={contact.id}
              contact={contact}
              transactionCount={transactionCount}
              labels={labels}
              meAvatarUrl={meAvatarUrl}
              renderAddresses={renderAddresses}
              onContactPress={onContactPress}
              onViewContact={onViewContact}
              onViewTransactions={onViewTransactions}
            />
          ))}
        </TableBody>
      </Table>
    </TableRoot>
  );
}
