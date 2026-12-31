import { readFileSync } from "node:fs";
import * as path from "node:path";
import get from "lodash/get";

export type GeneralLabels = Readonly<{
  title: string;
  section: string;
  theme: string;
  language: string;
  dateFormat: string;
  currency: string;
}>;

const MOBILE_I18N_DIR = path.resolve(__dirname, "../../../apps/ledger-live-mobile/src/locales");

const readMobileCatalog = (locale: string): unknown =>
  JSON.parse(readFileSync(path.join(MOBILE_I18N_DIR, locale, "common.json"), "utf8"));

const ENGLISH_CATALOG = readMobileCatalog("en");

export function newSettingsLabels(locale: string): GeneralLabels {
  const catalog = readMobileCatalog(locale);
  const label = (key: string): string => {
    const value: unknown = get(catalog, key) ?? get(ENGLISH_CATALOG, key);
    if (typeof value !== "string") {
      throw new TypeError(`Missing mobile i18n key "${key}" for locale "${locale}"`);
    }
    return value;
  };
  return {
    title: label("settings.title"),
    section: label("settings.sections.general"),
    theme: label("settings.general.theme.title"),
    language: label("settings.general.language.title"),
    dateFormat: label("settings.general.dateFormat.title"),
    currency: label("settings.general.currency.title"),
  };
}
