import type { NonAccountString } from "@ledgerhq/types-live";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { SetCurrentAccountHistDb } from "@ledgerhq/live-common/wallet-api/react/types";
import { DiscoverDB, WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import type { WebContents } from "electron";
import type { WebviewPolicy } from "~/bridge/webviewPolicy";

export interface WebviewTag extends Electron.WebviewTag {
  contentWindow: WebContents;
}

export type WebviewLoader = React.ComponentType<{
  manifest: LiveAppManifest;
  isLoading: boolean;
  description?: string;
}>;

export type WebviewProps = {
  // TODO: technically it's LiveAppManifest | AppManifest depends on `apiVersion`
  manifest: LiveAppManifest;
  inputs?: Record<string, NonAccountString | boolean | undefined>;
  onStateChange?: (webviewState: WebviewState) => void;
  customHandlers?: WalletAPICustomHandlers;
  currentAccountHistDb?: DiscoverDB["currentAccountHist"];
  setCurrentAccountHistDb?: SetCurrentAccountHistDb;
  currentAccountHistDbLoaded?: boolean;
  hideLoader?: boolean;
  webviewStyle?: React.CSSProperties;
  Loader?: WebviewLoader;
  webviewPolicy?: WebviewPolicy;
};

export type WebviewState = {
  url: string;
  canGoBack: boolean;
  canGoForward: boolean;
  title: string;
  loading: boolean;
  isAppUnavailable: boolean;
};

export type WebviewAPI = Pick<
  Electron.WebviewTag,
  "reload" | "goBack" | "goForward" | "openDevTools" | "loadURL" | "clearHistory"
> & {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  notify: (method: `event.${string}`, params: any) => void;
};
