import React from "react";
import { useContactsCompactListViewModel } from "../../hooks/useContactsCompactListViewModel";
import type { ContactsCompactListProps } from "./ContactsCompactList.types";
import { ContactsCompactListView } from "./ContactsCompactListView";

export function ContactsCompactList(props: ContactsCompactListProps): React.JSX.Element {
  return <ContactsCompactListView {...useContactsCompactListViewModel(props)} />;
}
