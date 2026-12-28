import React from "react";
import type { Account } from "@ledgerhq/types-live";
import ActivationEntry from "./ActivationEntry";

export default function AccountBalanceSummaryFooter({ account }: Readonly<{ account: Account }>) {
  return <ActivationEntry account={account} />;
}
