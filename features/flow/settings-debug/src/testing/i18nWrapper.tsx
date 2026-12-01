import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { DEBUG_ENTRIES, DEBUG_SECTIONS } from "../model/debugCatalog";

const titlesOf = (nodes: readonly { id: string }[]) =>
  Object.fromEntries(nodes.map(({ id }) => [id, id]));

const resources = {
  en: {
    translation: {
      settings: {
        debug: {
          userId: { title: "User ID", copied: "Copied" },
          analyticsConsole: {
            title: "Allow analytics console",
            description: "Display and allow opening analytics console.",
          },
          themeToggle: {
            title: "Theme toggle",
            description: "Display a floating overlay to quickly switch themes.",
          },
          back: "Back",
          layout: { grid: "Grid", list: "List" },
          tags: { destructive: "Destructive" },
          search: {
            placeholder: "Search debug tools",
            empty: "No debug tool matches your search",
            category: "Category",
          },
          sections: titlesOf(DEBUG_SECTIONS),
          entries: titlesOf(DEBUG_ENTRIES),
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
