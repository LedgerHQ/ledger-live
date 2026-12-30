import React from "react";
import { DefaultTheme, ThemeProvider } from "styled-components";
import { I18nextProvider } from "react-i18next";
import { I18nProvider } from "@shared/i18n";
import { MemoryRouter } from "react-router";
import theme, { colors } from "~/renderer/styles/theme";
import i18n from "~/renderer/i18n/init";
import TriggerAppReady from "~/renderer/components/TriggerAppReady";
import { CrashScreen } from "LLD/features/CrashScreen";
import LiveStyleSheetManager from "~/renderer/styles/LiveStyleSheetManager";
import { palettes as v3Palettes } from "@ledgerhq/react-ui/styles/index";
import { ThemeProvider as LumenThemeProvider } from "@ledgerhq/lumen-ui-react";

// Like App except it just render an error

const lightLiveTheme: DefaultTheme = {
  ...theme,
  colors: {
    ...v3Palettes.light,
    ...colors,
  },
} as unknown as DefaultTheme;
const App = ({ error }: { error: Error }) => (
  <LiveStyleSheetManager>
    <ThemeProvider theme={lightLiveTheme}>
      <I18nextProvider i18n={i18n}>
        <I18nProvider i18n={i18n}>
          <LumenThemeProvider colorScheme="light">
            <MemoryRouter>
              <CrashScreen withoutAppData error={error}>
                <TriggerAppReady />
              </CrashScreen>
            </MemoryRouter>
          </LumenThemeProvider>
        </I18nProvider>
      </I18nextProvider>
    </ThemeProvider>
  </LiveStyleSheetManager>
);
export default App;
