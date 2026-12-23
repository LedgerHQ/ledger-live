export type OpenExternal = (url: string) => void | Promise<void>;

export type LocalizationConfig = {
  currentLanguage: string;
  defaultLanguage: string;
  languages: Record<string, string>;
};

export type InAppBrowserPresentationStyle =
  | "fullScreen"
  | "pageSheet"
  | "formSheet"
  | "currentContext"
  | "overFullScreen"
  | "overCurrentContext"
  | "popover"
  | "automatic";

/** Options of the in-app browser. A platform ignores the options it does not support. */
export type InAppBrowserOptions = Readonly<{
  /** Hides the toolbar when the page scrolls. */
  enableBarCollapsing?: boolean;
  /** Color of the toolbar. */
  toolbarColor?: string;
  /** Android: shows the title of the page in the toolbar. */
  showTitle?: boolean;
  /** Android: adds a share item to the menu. */
  enableDefaultShareMenuItem?: boolean;
  /** Android: color of the secondary toolbar. */
  secondaryToolbarColor?: string;
  /** Android: package name of the browser that handles the page. */
  browserPackage?: string;
  /** Android: opens the browser in a new task. The default keeps it in the task of the app. */
  createTask?: boolean;
  /** Android: shows the page as a separate entry of the recent apps, with `createTask`. */
  showInRecents?: boolean;
  /** Android: launches the browser through a proxy activity, with `createTask`. */
  useProxyActivity?: boolean;
  /** iOS: tint color of the controls. */
  controlsColor?: string;
  /** iOS: label of the button that dismisses the browser. */
  dismissButtonStyle?: "done" | "close" | "cancel";
  /** iOS: opens the page in reader mode when available. */
  readerMode?: boolean;
  /** iOS: presentation style of the browser. */
  presentationStyle?: InAppBrowserPresentationStyle;
}>;

export type OpenInApp = (url: string, options?: InAppBrowserOptions) => void | Promise<void>;

export type OpenLinkOptions = Readonly<{
  sensitive?: boolean;
  /** `true` for the default in-app browser, or its options. */
  inApp?: boolean | InAppBrowserOptions;
}>;

export type OpenLink = (url: string, options?: OpenLinkOptions) => void;

export type LinkingConfig = {
  openExternal: OpenExternal;
  openInApp?: OpenInApp;
  onLinkOpened?: (url: string) => void;
  localization?: LocalizationConfig;
};
