import React from "react";
import type { RemoveAllAccountsRowProps } from "./RemoveAllAccountsRow.types";
import { RemoveAllAccountsRowView } from "./RemoveAllAccountsRowView";
import { useRemoveAllAccountsRowViewModel } from "./useRemoveAllAccountsRowViewModel";

export function RemoveAllAccountsRow(props: RemoveAllAccountsRowProps) {
  return <RemoveAllAccountsRowView {...useRemoveAllAccountsRowViewModel(props)} />;
}
