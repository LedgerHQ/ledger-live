import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";

const resources = {
  en: {
    translation: {
      settings: {
        title: "Settings",
        sections: {
          general: "General",
          assetManagement: "Asset management",
          security: "Security",
          notifications: "Notifications",
          privacy: "Privacy",
          about: "About",
          developer: "Developer",
          debug: "Debug",
        },
        developer: { title: "Developer" },
        debug: { title: "Debug" },
      },
      walletSync: {
        banner: {
          title: "Your wallet isn't synced",
          description: "Keep your portfolio up to date",
          cta: "Sync my wallet",
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
