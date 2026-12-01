import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";

const resources = {
  en: {
    translation: {
      settings: {
        debug: {
          userId: {
            title: "User ID",
            copied: "Copied",
          },
          analyticsConsole: {
            title: "Allow Analytics Console",
            description: "Display and allow opening analytics console.",
          },
          themeToggle: {
            title: "Theme Toggle",
            description: "Display a floating overlay to quickly switch themes.",
          },
          appJson: {
            title: "Load app.json",
            description: "Select an app.json file to import accounts and settings",
            button: "Browse",
            importing: "Importing...",
            invalidFileType: "Invalid file type. Expected a .json file.",
            importFailed: "Import failed: {{message}}",
            success_one: "Imported {{count}} account successfully.",
            success_other: "Imported {{count}} accounts successfully.",
            failed_one: "{{count}} account could not be loaded.",
            failed_other: "{{count}} accounts could not be loaded.",
          },
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
