import { ledgerLiveThemes } from "@ledgerhq/lumen-design-core";
import { ThemeProvider as LumenThemeProvider } from "@ledgerhq/lumen-ui-rnative";
import { defaultTheme, palettes } from "@ledgerhq/native-ui/styles/index";
import type { ReactNode } from "react";
import { ThemeProvider, type DefaultTheme } from "styled-components/native";

const theme = { ...defaultTheme, colors: { ...palettes.light }, theme: "light" } as DefaultTheme;

export function AppThemeProviders({ children }: { readonly children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <LumenThemeProvider themes={ledgerLiveThemes} colorScheme="light" locale="en">
        {children}
      </LumenThemeProvider>
    </ThemeProvider>
  );
}
