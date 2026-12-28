import React from "react";
import type { Account } from "@ledgerhq/types-live";
import { ActivationEntryView } from "./ActivationEntryView";
import { useActivationEntryViewModel } from "./useActivationEntryViewModel";

export default function ActivationEntry({ account }: Readonly<{ account: Account }>) {
  return <ActivationEntryView {...useActivationEntryViewModel({ account })} />;
}
