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
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
