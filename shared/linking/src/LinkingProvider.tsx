import React, { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { InAppBrowserOptions, LinkingConfig, OpenInApp, OpenLink } from "./types";
import { assertSafeUrl } from "./assertSafeUrl";
import { localizeUrl } from "./localizeUrl";
import { redactUrl } from "./redactUrl";

const LinkingContext = createContext<LinkingConfig | null>(null);

export function LinkingProvider({
  children,
  config,
}: Readonly<{
  children: ReactNode;
  config: LinkingConfig;
}>): React.JSX.Element {
  return <LinkingContext.Provider value={config}>{children}</LinkingContext.Provider>;
}

function callOpenInApp(openInApp: OpenInApp, url: string, inApp: true | InAppBrowserOptions) {
  return inApp === true ? openInApp(url) : openInApp(url, inApp);
}

export function useOpenLink(): OpenLink {
  const config = useContext(LinkingContext);
  if (!config) {
    throw new Error("useOpenLink must be used within a <LinkingProvider>");
  }
  const { openExternal, openInApp, onLinkOpened } = config;

  return useCallback(
    (url, options) => {
      assertSafeUrl(url);
      onLinkOpened?.(options?.sensitive ? redactUrl(url) : url);
      const inApp = options?.inApp;
      const opened = inApp && openInApp ? callOpenInApp(openInApp, url, inApp) : openExternal(url);
      Promise.resolve(opened).catch(() => {});
    },
    [openExternal, openInApp, onLinkOpened],
  );
}

export function useUrlLocalizer(): (url: string) => string {
  const localization = useContext(LinkingContext)?.localization;
  return useCallback(
    (url: string) => (localization ? localizeUrl(url, localization) : url),
    [localization],
  );
}

export function useLocalizedUrl(url: string): string {
  const localize = useUrlLocalizer();
  return useMemo(() => localize(url), [localize, url]);
}
