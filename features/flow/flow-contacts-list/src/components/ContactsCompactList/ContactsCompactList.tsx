import React from "react";
import type { ContactsCompactListProps } from "./ContactsCompactList.types";
import { ContactsCompactListView } from "./ContactsCompactListView";
import { useContactsCompactListViewModel } from "./useContactsCompactListViewModel";

export function ContactsCompactList(props: ContactsCompactListProps) {
  return <ContactsCompactListView {...useContactsCompactListViewModel(props)} />;
}
