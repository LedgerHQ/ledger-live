import React, { type ComponentProps, type ReactNode } from "react";
import { Linking } from "react-native";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";

const linking = { openExternal: (url: string) => Linking.openURL(url) };

export function TestProviders({
  resources,
  children,
}: Readonly<{
  resources: ComponentProps<typeof I18nTestProvider>["resources"];
  children: ReactNode;
}>) {
  return (
    <I18nTestProvider resources={resources}>
      <LinkingProvider config={linking}>{children}</LinkingProvider>
    </I18nTestProvider>
  );
}
