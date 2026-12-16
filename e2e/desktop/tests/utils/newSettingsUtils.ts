import { readFileSync } from "node:fs";
import * as path from "node:path";
import get from "lodash/get";
import type { Application } from "tests/page";
import type { GeneralLabels } from "tests/page/newSettings.page";

const DESKTOP_I18N_DIR = path.resolve(
  __dirname,
  "../../../../apps/ledger-live-desktop/static/i18n",
);

const readDesktopCatalog = (locale: string): unknown =>
  JSON.parse(readFileSync(path.join(DESKTOP_I18N_DIR, locale, "app.json"), "utf8"));

const ENGLISH_CATALOG = readDesktopCatalog("en");

export function newSettingsLabels(locale: string): GeneralLabels {
  const catalog = readDesktopCatalog(locale);
  const label = (key: string): string => {
    const value: unknown = get(catalog, key) ?? get(ENGLISH_CATALOG, key);
    if (typeof value !== "string") {
      throw new TypeError(`Missing desktop i18n key "${key}" for locale "${locale}"`);
    }
    return value;
  };
  return {
    title: label("settings.title"),
    section: label("settings.sections.general"),
    theme: label("settings.general.theme.title"),
    language: label("settings.general.language.title"),
    currency: label("settings.general.currency.title"),
  };
}

export async function openSettingsWithDeviceLanguages(app: Application) {
  await Promise.all([app.newSettings.waitForDeviceLanguages(), app.mainNavigation.openSettings()]);
}
