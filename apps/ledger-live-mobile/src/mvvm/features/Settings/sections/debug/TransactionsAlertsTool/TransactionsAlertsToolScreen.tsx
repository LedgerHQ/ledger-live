import React from "react";
import { TransactionsAlertsTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { useTransactionsAlertsAdapter } from "./useTransactionsAlertsAdapter";

export function TransactionsAlertsToolScreen() {
  return (
    <SettingsScrollView>
      <TransactionsAlertsTool {...useTransactionsAlertsAdapter()} />
    </SettingsScrollView>
  );
}
