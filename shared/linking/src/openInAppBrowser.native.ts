import { openBrowserAsync, WebBrowserPresentationStyle } from "expo-web-browser";
import type { InAppBrowserPresentationStyle, OpenInApp } from "./types";

const PRESENTATION_STYLES: Record<InAppBrowserPresentationStyle, WebBrowserPresentationStyle> = {
  fullScreen: WebBrowserPresentationStyle.FULL_SCREEN,
  pageSheet: WebBrowserPresentationStyle.PAGE_SHEET,
  formSheet: WebBrowserPresentationStyle.FORM_SHEET,
  currentContext: WebBrowserPresentationStyle.CURRENT_CONTEXT,
  overFullScreen: WebBrowserPresentationStyle.OVER_FULL_SCREEN,
  overCurrentContext: WebBrowserPresentationStyle.OVER_CURRENT_CONTEXT,
  popover: WebBrowserPresentationStyle.POPOVER,
  automatic: WebBrowserPresentationStyle.AUTOMATIC,
};

export const openInAppBrowser: OpenInApp = async (url, options) => {
  const { presentationStyle, ...rest } = options ?? {};
  await openBrowserAsync(url, {
    createTask: false,
    ...rest,
    ...(presentationStyle && { presentationStyle: PRESENTATION_STYLES[presentationStyle] }),
  });
};
