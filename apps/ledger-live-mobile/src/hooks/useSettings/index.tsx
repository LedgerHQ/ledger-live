import { useSelector } from "~/context/hooks";
import {
  languageSelector,
  localeSelector,
  themeSelector,
  osThemeSelector,
  resolvedThemeSelector,
} from "~/reducers/settings";
import type { OsTheme, Theme } from "@features/platform-settings-theme";

type ResolvedTheme = "light" | "dark";

interface UseSettingsResult {
  language: string;
  locale: string;
  theme: Theme;
  osTheme: OsTheme | null;
  resolvedTheme: ResolvedTheme;
}

const useSettings = (): UseSettingsResult => {
  // Language & Locale
  const language = useSelector(languageSelector);
  const locale = useSelector(localeSelector);

  // Theme
  const theme = useSelector(themeSelector);
  const osTheme = useSelector(osThemeSelector);
  const resolvedTheme = useSelector(resolvedThemeSelector);

  return {
    language,
    locale,
    theme,
    osTheme,
    resolvedTheme,
  };
};

export default useSettings;
