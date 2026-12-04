import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";

const resources = {
  en: {
    translation: {
      settings: {
        developerSection: {
          developerMode: {
            title: "Developer mode",
            description: "Show developer and testnet apps in My Ledger.",
          },
          allowDebugApps: {
            title: "Allow debug apps",
            description: "Display and allow opening debug tagged platform apps.",
          },
          allowExperimentalApps: {
            title: "Allow experimental apps",
            description: "Display and allow opening experimental tagged platform apps.",
          },
          mockAppUpdate: {
            title: "Mock app update",
            description:
              "Display available app update in My Ledger, it will reinstall the same app version",
          },
          catalogProvider: {
            title: "Set the catalog apps provider",
            description: "Apps catalog used by Ledger Wallet",
            production: "Production",
            custom: "Custom",
            placeholder: "https://…",
            apply: "Apply",
            checking: "Checking…",
            invalid: "No apps found at this URL",
            valid: "This catalog serves apps",
          },
          enablePlatformDevTools: {
            title: "Enable platform dev tools",
            description: "Enable opening platform apps dev tools window",
          },
          localApps: {
            title: "Add a local app",
            description: "Browse local files and add a local app using a local manifest",
            browse: "Browse",
            create: "Create",
            open: "Open",
            more: "More actions",
            export: "Export",
            delete: "Delete",
          },
          exchangeDevMode: {
            title: "Exchange dev mode",
            description: "Add exchange provider's info",
          },
          exchangeProviderInfo: {
            title: "Exchange provider info",
            description: "Paste the provider's info in CAL format, then apply it",
            placeholder: "Provider info (CAL format)",
            apply: "Apply",
          },
          exchangeTestPartnerMode: {
            title: "Exchange in Test Partner Mode",
            description: "Enable use of the partner stage public key",
          },
          calReference: {
            title: "Custom CAL reference",
            description: "Specify a custom branch, commit or tag to use for all CAL requests",
          },
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
