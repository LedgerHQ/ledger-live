import React from "react";
import type { Account } from "@ledgerhq/types-live";
import { ActivationEntryView } from "./ActivationEntry/ActivationEntryView";
import { useActivationEntryViewModel } from "./ActivationEntry/useActivationEntryViewModel";

// The legacy account screen calls this as a function and shows its Earn section whenever the
// result is not null, so a hidden entry must return null rather than an element that renders nothing.
export default function AccountBalanceSummaryFooter({ account }: Readonly<{ account: Account }>) {
  const viewModel = useActivationEntryViewModel({ account });
  if (!viewModel.visible) return null;
  return <ActivationEntryView {...viewModel} />;
}
