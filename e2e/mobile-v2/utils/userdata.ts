import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import cloneDeep from "lodash/cloneDeep";
import merge from "lodash/merge";

/** An onboarded app with no accounts, the first-use receive verify hint already seen. */
const BASE_USERDATA = {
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

export type UserdataOptions = {
  /** A file of `userdata/`, merged over the base. */
  userdata?: string;
  /** Slices of `data` merged over the base and the userdata file; `settings` still wins. */
  appState?: Record<string, unknown>;
  settings?: Record<string, unknown>;
};

const readUserdataFile = (name: string) =>
  JSON.parse(readFileSync(path.resolve("userdata", `${name}.json`), "utf-8"));

function buildUserdata({ userdata, appState, settings }: UserdataOptions) {
  return merge(
    cloneDeep(BASE_USERDATA),
    userdata ? readUserdataFile(userdata) : {},
    { data: cloneDeep(appState ?? {}) },
    { data: { settings: cloneDeep(settings ?? {}) } },
  );
}

/** Writes the merged userdata to a temp file of `userdata/temp/` and returns its path. */
export function writeTempUserdata(options: UserdataOptions): string {
  const tempDir = path.resolve("userdata", "temp");
  mkdirSync(tempDir, { recursive: true });
  const filePath = path.join(tempDir, `temp-userdata-${randomUUID()}.json`);
  writeFileSync(filePath, JSON.stringify(buildUserdata(options)));
  return filePath;
}
