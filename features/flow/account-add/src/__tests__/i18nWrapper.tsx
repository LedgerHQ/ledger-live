import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";

export const addAccountFlowLabels = {
  scanning: "Checking the blockchain...",
  selecting: "Select the accounts you want to add",
  found: "We found {{count}} accounts",
  found_one: "We found {{count}} account",
  continue: "Confirm",
  continueShareViewKey_one: "Share view key",
  continueShareViewKey_other: "Share view keys",
  stop: "Stop scanning",
  newAccount: "New account",
  editName: "Edit name",
  nothingToAdd: "No accounts to add",
  alreadyEmpty: "This account is already in your wallet",
  regionRestricted: "This asset is not available in your region",
  scanFailed: "The scan could not finish",
  completionFailed: "The accounts could not be completed",
  addFailed: "The accounts could not be added",
};

export const addAccountCompletionLabels = {
  approve: "Approve on your device…",
  pending: "Completing accounts…",
};

const resources = {
  en: {
    translation: {
      addAccount: { flow: addAccountFlowLabels, completion: addAccountCompletionLabels },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
