import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";

const resources = {
  en: {
    translation: {
      settings: {
        assetManagement: {
          hideEmptyTokenAccounts: {
            title: "Hide empty accounts",
            description: "Hide accounts with zero balance.",
          },
          filterTokenOperationsZeroAmount: {
            title: "Hide transactions if value is 0",
            description: "Hiding transactions can prevent address poisoning attacks.",
          },
          hiddenTokens: {
            title: "Hidden assets",
            description:
              "You can select an asset, click on the three vertical dots and select 'Hide from portfolio'.",
            manage: "Manage",
            sheetTitle: "Hidden assets",
            sheetDescription: "Unhide an asset to display it in Ledger Wallet.",
            empty: "You have no hidden assets.",
            showToken: "Show {{token}}",
          },
          assetSettings: {
            title: "Asset settings",
            description: "Manage units and number of network confirmations.",
            listDescription: "Select an asset to manage its settings",
            sheetTitle: "{{asset}} settings",
            confirmations: "Number of confirmation",
            confirmationsHint: "Enter a whole number between {{min}} and {{max}}.",
            unit: "Unit",
            confirm: "Confirm",
          },
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
