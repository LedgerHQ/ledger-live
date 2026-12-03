import type { SettingsPort, UpdateOf } from "@features/flow-settings";

export type LocalApp = Readonly<{ id: string; name: string; url: string }>;

/** What the Developer section reads from the app. */
export type SettingsDeveloperValues = Readonly<{
  /** Whether developer and testnet apps show in My Ledger. */
  developerMode: boolean;
  /** Whether the app forces `developerMode`, so the user cannot change it. */
  developerModeReadOnly: boolean;
  allowDebugApps: boolean;
  allowExperimentalApps: boolean;
  mockAppUpdate: boolean;
  /** Whether the apps can open their dev tools window. Left out by an app without that window. */
  enablePlatformDevTools?: boolean;
  /** Where the live apps catalog comes from: "production", or the URL of a custom provider. */
  catalogProvider: string;
  /** Apps added from a local manifest, listed by an app that implements `LocalAppsListPort`. */
  localApps?: readonly LocalApp[];
  exchangeDevMode: boolean;
  /** Whether the exchange flows use the partner stage public key. */
  exchangeTestPartnerMode: boolean;
}>;

/** The settings the section can change. */
export type SettingsDeveloperUpdate = UpdateOf<
  Required<Omit<SettingsDeveloperValues, "developerModeReadOnly" | "localApps">>
>;

/** Local apps listed in the section, each with its own actions. */
export type LocalAppsListPort = Readonly<{
  /** Lets the developer pick a manifest file and adds the apps it declares. */
  importLocalApps(): void;
  /** Opens the form that creates a local app manifest. */
  createLocalApp(): void;
  openLocalApp(id: string): void;
  /** Saves the manifest of the local app to a file. */
  exportLocalApp(id: string): void;
  removeLocalApp(id: string): void;
}>;

/** Local apps managed in a screen of the app, opened from one row. */
export type LocalAppsScreenPort = Readonly<{
  openLocalApps(): void;
}>;

/** The port the app provides to the Developer section. */
export type SettingsDeveloperPort = SettingsPort<SettingsDeveloperValues, SettingsDeveloperUpdate> &
  Readonly<{
    /** Registers the exchange provider info typed by the developer, in CAL format. */
    applyExchangeProviderInfo(info: string): void;
    /** Tells whether the URL serves a catalog with at least one live app. Never rejects. */
    checkCatalogProvider(url: string): Promise<boolean>;
    /** Opens the screen that sets a custom CAL reference. Left out by an app without that screen. */
    openCalReference?(): void;
  }> &
  (LocalAppsListPort | LocalAppsScreenPort);
