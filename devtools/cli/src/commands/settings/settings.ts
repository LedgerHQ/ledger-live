import { z } from "zod";
import type { AppConnection } from "../../connection/appConnection.ts";
import { CliError } from "../../errors.ts";
import { readAppState } from "../readAppState.ts";

export const THEMES = ["light", "dark", "system"];
export const LANGUAGES = [
  "system",
  "de",
  "en",
  "es",
  "fr",
  "ja",
  "ko",
  "pt",
  "ru",
  "th",
  "tr",
  "zh",
];

const StateSchema = z.object({
  settingsTheme: z.object({ theme: z.string() }),
  settingsLanguage: z.object({ language: z.string().nullable() }),
});

const readSettings = (app: AppConnection) => readAppState(app, StateSchema, "settings");

export const getTheme = async (app: AppConnection): Promise<string> =>
  (await readSettings(app)).settingsTheme.theme;

export const getLanguage = async (app: AppConnection): Promise<string> =>
  (await readSettings(app)).settingsLanguage.language ?? "system";

function assertChoice(value: string, choices: readonly string[]): void {
  if (!choices.includes(value)) {
    throw new CliError("INVALID_VALUE", `"${value}" is not one of: ${choices.join(", ")}.`);
  }
}

export async function setTheme(app: AppConnection, theme: string): Promise<string> {
  assertChoice(theme, THEMES);
  app.dispatch({ type: "settingsTheme/setTheme", payload: theme });
  return getTheme(app);
}

export async function setLanguage(app: AppConnection, language: string): Promise<string> {
  assertChoice(language, LANGUAGES);
  app.dispatch({
    type: "settingsLanguage/setLanguage",
    payload: language === "system" ? null : language,
  });
  return getLanguage(app);
}
