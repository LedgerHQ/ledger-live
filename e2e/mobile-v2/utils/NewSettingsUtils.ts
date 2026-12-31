import { readFileSync } from "node:fs";
import path from "node:path";

export type GeneralLabels = Readonly<{
  section: string;
  language: string;
  dateFormat: string;
  currency: string;
}>;

const MOBILE_I18N_DIR = path.resolve(__dirname, "../../../apps/ledger-live-mobile/src/locales");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readMobileCatalog = (locale: string): unknown =>
  JSON.parse(readFileSync(path.join(MOBILE_I18N_DIR, locale, "common.json"), "utf8"));

export function newSettingsLabels(locale: string): GeneralLabels {
  const catalog = readMobileCatalog(locale);
  const label = (key: string): string => {
    const value = key
      .split(".")
      .reduce<unknown>((node, part) => (isRecord(node) ? node[part] : undefined), catalog);
    if (typeof value !== "string") {
      throw new TypeError(`Missing mobile i18n key "${key}" for locale "${locale}"`);
    }
    return value;
  };
  return {
    section: label("settings.sections.general"),
    language: label("settings.general.language.title"),
    dateFormat: label("settings.general.dateFormat.title"),
    currency: label("settings.general.currency.title"),
  };
}
