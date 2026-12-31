import type { AccountLike } from "@ledgerhq/types-live";
import type { ServerConfig } from "@ledgerhq/wallet-api-server";
import type { AccountNamesState } from "@domain/entity-account-name";
import type { StateDB } from "../../hooks/useDBRaw";
import type { AppManifest, WalletAPICustomHandlers, DiscoverDB } from "../types";
import type { BridgeSession } from "../bridgeSession";
import type { LiveAppManifest } from "../../platform/types";
import type { TrackingAPI } from "../tracking";
import type { UiHook } from "../handlers/types";

export type RecentlyUsedDB = StateDB<DiscoverDB, DiscoverDB["recentlyUsed"]>;
export type CacheBustedLiveAppsDB = StateDB<DiscoverDB, DiscoverDB["cacheBustedLiveApps"]>;
export type LocalLiveAppDB = StateDB<DiscoverDB, DiscoverDB["localLiveApp"]>;
export type CurrentAccountHistDB = StateDB<DiscoverDB, DiscoverDB["currentAccountHist"]>;
export type SetCurrentAccountHistDb = CurrentAccountHistDB[1];

export interface Categories {
  categories: string[];
  manifestsByCategories: Map<string, AppManifest[]>;
  selected: string;
  setSelected: (val: string) => void;
  reset: () => void;
}

export type CategoryId = Categories["selected"];

export interface LocalLiveApp {
  state: LiveAppManifest[];
  addLocalManifest: (manifest: LiveAppManifest) => void;
  removeLocalManifestById: (manifestId: string) => void;
  getLocalLiveAppManifestById: (manifestId: string) => LiveAppManifest | undefined;
}

export interface RecentlyUsed {
  data: RecentlyUsedManifest[];
  append: (manifest: AppManifest) => void;
  clear: () => void;
}

export type RecentlyUsedManifest = AppManifest & { usedAt: UsedAt };
export type UsedAt = {
  unit?: Intl.RelativeTimeFormatUnit;
  diff: number;
};

export interface DisclaimerRaw {
  onConfirm: (manifest: AppManifest, isChecked: boolean) => void;
  onSelect: (manifest: AppManifest) => void;
}

export type useWalletAPIServerOptions = {
  accountNames: AccountNamesState;
  manifest: AppManifest;
  accounts: AccountLike[];
  tracking: TrackingAPI;
  config: ServerConfig;
  webviewHook: {
    reload: () => void;
  };
  /**
   * Transport of the server: one server runs per session, i.e. per main-frame origin.
   * The webview host feeds it the messages it accepted (see `useBridgeSession`).
   */
  bridgeSession: BridgeSession;
  acquireDeviceTransport?: () => () => void;
  uiHook: Partial<UiHook>;
  customHandlers?: WalletAPICustomHandlers;
};
