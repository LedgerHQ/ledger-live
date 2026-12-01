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
            title: "Allow analytics console",
            description: "Display and allow opening analytics console.",
          },
          themeToggle: {
            title: "Theme toggle",
            description: "Display a floating overlay to quickly switch themes.",
          },
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
