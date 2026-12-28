import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import cloneDeep from "lodash/cloneDeep";
import merge from "lodash/merge";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { loadConfig } from "@e2e/bridge/server";

const USERDATA_DIR = path.resolve(__dirname, "../userdata");

/** An onboarded app with no accounts, the first-use receive verify hint already seen. */
export const BASE_USERDATA = {
  data: {
    settings: {
      hasCompletedOnboarding: true,
      counterValue: "USD",
      language: "en",
      theme: "light",
      region: null,
      locale: "en-US",
      orderAccounts: "balance|desc",
      autoLockTimeout: 10,
      marketIndicator: "western",
      currenciesSettings: {},
      pairExchanges: {},
      developerMode: false,
      loaded: true,
      shareAnalytics: false,
      sharePersonalizedRecommandations: false,
      hasSeenAnalyticsOptInPrompt: true,
      analyticsEnabled: false,
      personalizedRecommendationsEnabled: false,
      trackingEnabled: false,
      sentryLogs: true,
      readOnlyModeEnabled: false,
      hasOrderedNano: true,
      lastUsedVersion: "99.99.99",
      dismissedBanners: [],
      accountsViewMode: "list",
      showAccountsHelperBanner: true,
      hideEmptyTokenAccounts: false,
      sidebarCollapsed: false,
      discreetMode: false,
      preferredDeviceModel: "nanoS",
      hasInstalledApps: true,
      dismissedDynamicCards: [],
      seenDevices: [],
      blacklistedTokenIds: [],
      swapAcceptedProviderIds: [],
      deepLinkUrl: null,
      firstTimeLend: false,
      swapProviders: [],
      showClearCacheBanner: false,
      hasPassword: false,
    },
    receiveVerifyHint: {
      hasSeenReceiveVerifyHint: true,
    },
    accounts: [],
  },
};

/** A Nano S that has already been connected, with the Bitcoin and Ethereum apps installed. */
export const LAST_SEEN_DEVICE_SETTINGS = {
  seenDevices: [
    {
      modelId: "nanoS",
      deviceInfo: {
        version: "2.1.0",
        mcuVersion: "1.12",
        seVersion: "2.1.0",
        majMin: "2.1.0",
        providerName: null,
        targetId: 823132164,
        seTargetId: 823132164,
        seFlags: [],
        hasDevFirmware: false,
        isOSU: false,
        isBootloader: false,
        isRecoveryMode: false,
        managerAllowed: false,
        pinValidated: true,
        onboarded: true,
        bootloaderVersion: "0.11",
        hardwareVersion: 0,
        languageId: 0,
      },
      apps: [
        { name: "Bitcoin", version: "2.1.2" },
        { name: "Ethereum", version: "1.10.2" },
      ],
    },
  ],
};

export const CONTACTS_INTRODUCTION_DISMISSED_SETTINGS = {
  hasDismissedContactsFeatureIntroduction: true,
};

export type UserdataOptions = {
  /** A file of `userdata/`, merged over the base. */
  userdata?: string;
  /** Slices of `data` merged over the base and the userdata file; `settings` still wins. */
  appState?: Record<string, unknown>;
  settings?: Record<string, unknown>;
};

export const getUserdataPath = (name: string) => path.join(USERDATA_DIR, `${name}.json`);

const readUserdataFile = (name: string) =>
  JSON.parse(fs.readFileSync(getUserdataPath(name), "utf-8"));

export function buildUserdata({ userdata, appState, settings }: UserdataOptions) {
  return merge(
    cloneDeep(BASE_USERDATA),
    userdata ? readUserdataFile(userdata) : {},
    { data: cloneDeep(appState ?? {}) },
    { data: { settings: cloneDeep(settings ?? {}) } },
  );
}

/** Writes the merged userdata to a temp file of `userdata/` and returns its name. */
export function writeTempUserdata(options: UserdataOptions): string {
  const name = `temp-userdata-${randomUUID()}`;
  fs.writeFileSync(getUserdataPath(name), JSON.stringify(buildUserdata(options)));
  return name;
}

/** Loads the merged userdata into the running app, as `app.init` does once setup is done. */
export async function loadUserdata(options: UserdataOptions = {}): Promise<void> {
  const name = writeTempUserdata(options);
  try {
    await loadConfig(name, true);
  } finally {
    fs.unlinkSync(getUserdataPath(name));
  }
}

type RawTokenAccount = { id: string; tokenId?: string };
export type RawAccount = {
  id: string;
  currencyId: string;
  index?: number;
  freshAddress?: string;
  subAccounts?: RawTokenAccount[];
};

export const readUserdataAccounts = (name: string): RawAccount[] =>
  (readUserdataFile(name)?.data?.accounts ?? []).map((entry: { data: RawAccount }) => entry.data);

/** Address of `account` among the accounts `app.init` loaded. */
export function getLoadedAccountAddress(accounts: RawAccount[], account: Account): string {
  const loaded = accounts.find(
    ({ currencyId, index }) => currencyId === account.currency.id && index === account.index,
  );
  if (!loaded?.freshAddress) throw new Error(`${account.accountName} is not loaded`);
  return loaded.freshAddress;
}
