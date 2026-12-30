import type { AppConnection } from "../../connection/appConnection.ts";
import type { CommandDefinition } from "../types.ts";
import { getLanguage, getTheme, setLanguage, setTheme } from "./settings.ts";

const parseSetting =
  (
    get: (app: AppConnection) => Promise<string>,
    set: (app: AppConnection, value: string) => Promise<string>,
  ): CommandDefinition["parse"] =>
  ([value, ...others]) => {
    if (others.length > 0) return undefined;
    return app => (value ? set(app, value) : get(app));
  };

export const settingCommands: readonly CommandDefinition[] = [
  {
    name: "theme",
    help: [{ args: "[light|dark|system]", description: "Print or set the theme" }],
    parse: parseSetting(getTheme, setTheme),
  },
  {
    name: "language",
    help: [{ args: "[<code>|system]", description: "Print or set the language" }],
    parse: parseSetting(getLanguage, setLanguage),
  },
];
