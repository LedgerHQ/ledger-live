import {
  settingsAssetManagementInitialState,
  type SettingsAssetManagementState,
} from "@domain/entity-settings-asset-management";
import {
  settingsCurrencyInitialState,
  type SettingsCurrencyState,
} from "@features/platform-settings-currency";
import {
  settingsLanguageInitialState,
  type SettingsLanguageState,
} from "@features/platform-settings-language";
import {
  settingsPrivacyInitialState,
  type SettingsPrivacyState,
} from "@features/platform-settings-privacy";
import {
  settingsThemeInitialState,
  type SettingsThemeState,
} from "@features/platform-settings-theme";
import {
  settingsSecurityInitialState,
  type SettingsSecurityState,
} from "@domain/entity-settings-security";
import type { Dispatch, MiddlewareAPI, UnknownAction } from "@reduxjs/toolkit";
import { LARGE_SCREEN_UPSELL_MODAL } from "@features/flow-large-screen-upsell";
import {
  cryptoAssetsApi,
  extractPersistedCALFromState,
  persistedCALContentEqual,
  type PersistedCAL,
} from "@domain/api-currency-token";
import {
  agentIntentIdentityInitialState,
  importAgentIntentIdentity,
  readPersistedAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { mockAgentIntentIdentityState } from "@domain/entity-agent-intent-identity/slice.mock";
import { usdcToken } from "LLD/features/__mocks__/useSelectAssetFlow.mock";
import { setKey } from "~/renderer/storage";
import type { State } from "../../reducers";
import DBMiddleware from "../db";
import { walletStateExportShouldDiffer } from "~/renderer/reducers/wallet";
import { accountsPersistedStateChanged } from "@ledgerhq/live-common/account/index";
import {
  accountAnalyticsIntroductionSlice,
  dismissAccountAnalyticsIntroduction,
  overrideAccountAnalyticsIntroductionEligibility,
  recordAccountAnalyticsIntroductionEligibility,
  resetAccountAnalyticsIntroduction,
  restoreAccountAnalyticsIntroduction,
  type AccountAnalyticsIntroductionState,
} from "@features/flow-account-detail-analytics-notice/state";

jest.mock("~/renderer/storage", () => ({
  setKey: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/postOnboarding/reducer", () => ({
  postOnboardingSelector: jest.fn(() => ({})),
}));

jest.mock("@ledgerhq/live-common/postOnboarding/actions", () => ({
  actionTypePrefix: "POST_ONBOARDING_",
}));

jest.mock("../../reducers/settings", () => ({
  settingsStoreSelector: (state: FakeState) => state.settings,
  areSettingsLoaded: (state: FakeState) => state.settings.loaded === true,
}));

jest.mock("~/renderer/reducers/wallet", () => ({
  accountUserDataExportSelector: jest.fn(() => null),
  walletStateExportShouldDiffer: jest.fn(() => false),
  exportWalletState: jest.fn(s => s),
}));

jest.mock("@ledgerhq/ledger-key-ring-protocol/store", () => ({
  trustchainStoreActionTypePrefix: "TRUSTCHAIN_STORE_",
  trustchainStoreSelector: jest.fn(state => state.trustchain),
}));

jest.mock("@domain/api-currency-token", () => ({
  ...jest.requireActual("@domain/api-currency-token"),
  extractPersistedCALFromState: jest.fn(() => ({ tokens: [] })),
  persistedCALContentEqual: jest.fn(() => true),
}));

// The CAL save throttle lives at module level: let each test reach the save at once.
jest.mock("lodash/throttle", () => (fn: unknown) => fn);

jest.mock("../../reducers/market", () => ({
  marketStoreSelector: (state: FakeState) => state.market,
}));

jest.mock("@domain/entity-client-identity", () => ({
  exportIdentitiesForPersistence: jest.fn(s => s),
}));

jest.mock("@features/flow-pay-balance/state", () => ({
  payCardBalancePersistedSelector: (state: FakeState) => ({
    balanceFilter: state.payCardBalance.balanceFilter,
  }),
}));

jest.mock("@features/flow-pay-feature-tour/state", () => ({
  payCardFeatureTourPersistedSelector: (state: FakeState) => ({
    hasSeenFeatureTour: state.payCardFeatureTour.hasSeenFeatureTour,
  }),
}));

jest.mock("@features/flow-pay-card-auth/state", () => ({
  ...jest.requireActual("@features/flow-pay-card-auth/state"),
  payCardLoginIntroPersistedSelector: (state: FakeState) => ({
    hasSeenLoginIntro: state.payCardLoginIntro.hasSeenLoginIntro,
  }),
}));

jest.mock("@ledgerhq/live-common/account/index", () => ({
  accountsPersistedStateChanged: jest.fn(() => false),
}));

const mockedSetKey = jest.mocked(setKey);

const savedSettingsOf = (state: FakeState) => ({
  ...state.settings,
  theme: "dark",
  discreetMode: state.settingsSecurity.hideBalance,
  mevProtection: state.settingsSecurity.mevProtection,
  autoLockTimeout: state.settingsSecurity.autoLockTimeout,
  ...state.settingsAssetManagement,
  language: state.settingsLanguage.language,
  locale: state.settingsLanguage.locale,
  region: state.settingsLanguage.region,
  counterValue: state.settingsCurrency.counterValue,
  shareAnalytics: false,
  sharePersonalizedRecommandations: false,
  crashReporting: true,
  analyticsConsentInfo: { consentDate: null, privacyPolicyVersion: null },
  lastAnalyticsConsentDate: null,
  privacyPolicyVersion: null,
});

type FakeState = {
  accountAnalyticsIntroduction: AccountAnalyticsIntroductionState;
  settings: { loaded: boolean; starredMarketCoins: string[] };
  settingsCurrency: SettingsCurrencyState;
  settingsLanguage: SettingsLanguageState;
  settingsPrivacy: SettingsPrivacyState;
  settingsTheme: SettingsThemeState;
  settingsSecurity: SettingsSecurityState;
  settingsAssetManagement: SettingsAssetManagementState;
  market: Record<string, unknown>;
  application: { isLocked: boolean };
  wallet: unknown;
  accounts: unknown[];
  identities: unknown;
  history: unknown;
  featureFlags: {
    overrides: unknown;
    bannerVisible: unknown;
    remoteFlagsReady?: unknown;
    cachedFlagsSettled?: unknown;
  };
  liveConfigOverrides: { overrides: Record<string, unknown> };
  largeScreenUpsellModal: { retriesModal: number; lastSeenAt: number | null };
  payCardBalance: {
    balanceFilter: string;
  };
  payCardFeatureTour: {
    hasSeenFeatureTour: boolean;
  };
  receiveVerifyHint: {
    hasSeenReceiveVerifyHint: boolean;
  };
  payCardLoginIntro: {
    hasSeenLoginIntro: boolean;
  };
  payCardOnboardingWidget: {
    hasCompletedOnboarding: boolean;
    analyticsCardId: string | null;
    reportedAnalyticsMilestones: unknown[];
    hasReadCardAccount: boolean;
  };
  trustchain?: unknown;
  agentIntentIdentity: unknown;
};

const baseState = (): FakeState => ({
  accountAnalyticsIntroduction: { hasDismissed: false, isEligible: null },
  settings: { loaded: true, starredMarketCoins: [] },
  settingsCurrency: settingsCurrencyInitialState,
  settingsLanguage: settingsLanguageInitialState,
  settingsPrivacy: settingsPrivacyInitialState,
  settingsTheme: settingsThemeInitialState,
  settingsSecurity: settingsSecurityInitialState,
  settingsAssetManagement: settingsAssetManagementInitialState,
  market: { currentPage: 1 },
  application: { isLocked: false },
  wallet: {},
  accounts: [],
  identities: {},
  history: {},
  featureFlags: { overrides: {}, bannerVisible: false },
  liveConfigOverrides: { overrides: {} },
  agentIntentIdentity: agentIntentIdentityInitialState,
  largeScreenUpsellModal: { retriesModal: 0, lastSeenAt: null },
  payCardBalance: { balanceFilter: "all" },
  payCardFeatureTour: { hasSeenFeatureTour: false },
  receiveVerifyHint: { hasSeenReceiveVerifyHint: false },
  payCardLoginIntro: { hasSeenLoginIntro: false },
  payCardOnboardingWidget: {
    hasCompletedOnboarding: false,
    analyticsCardId: null,
    reportedAnalyticsMilestones: [],
    hasReadCardAccount: false,
  },
});

function runMiddleware(states: FakeState[], action: { type: string; payload?: unknown }) {
  let callCount = 0;
  const store = {
    getState: () => states[Math.min(callCount, states.length - 1)] as unknown as State,
    dispatch: jest.fn(),
  } as MiddlewareAPI<Dispatch<UnknownAction>, State>;
  const next = jest.fn(() => {
    callCount += 1;
    return action;
  });

  return DBMiddleware(store)(next)(action);
}

describe("DBMiddleware - MARKET branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  it("persists settings when a MARKET_* action mutates the settings slice (e.g. MARKET_ADD_STARRED_COINS)", () => {
    const before = baseState();
    const after: FakeState = {
      ...before,
      settings: { ...before.settings, starredMarketCoins: ["bitcoin"] },
    };

    runMiddleware([before, after], { type: "MARKET_ADD_STARRED_COINS", payload: "bitcoin" });

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "settings", savedSettingsOf(after));
    expect(mockedSetKey).not.toHaveBeenCalledWith("app", "market", expect.anything());
  });

  it("persists market (only) when a MARKET_* action mutates the market slice", () => {
    const before = baseState();
    const after: FakeState = {
      ...before,
      market: { currentPage: 2 },
    };

    runMiddleware([before, after], { type: "MARKET_SET_CURRENT_PAGE", payload: 2 });

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "market", after.market);
    expect(mockedSetKey).not.toHaveBeenCalledWith("app", "settings", expect.anything());
  });

  it("persists both market and settings if both slices change on a MARKET_* action", () => {
    const before = baseState();
    const after: FakeState = {
      ...before,
      market: { currentPage: 2 },
      settings: { ...before.settings, starredMarketCoins: ["bitcoin"] },
    };

    runMiddleware([before, after], { type: "MARKET_ADD_STARRED_COINS", payload: "bitcoin" });

    expect(mockedSetKey).toHaveBeenCalledTimes(2);
    expect(mockedSetKey).toHaveBeenNthCalledWith(1, "app", "market", after.market);
    expect(mockedSetKey).toHaveBeenNthCalledWith(2, "app", "settings", savedSettingsOf(after));
  });

  it("does not persist anything when neither slice changed", () => {
    const state = baseState();
    runMiddleware([state, state], { type: "MARKET_NOOP" });

    expect(mockedSetKey).not.toHaveBeenCalled();
  });

  it("does not persist settings on a MARKET_* action when settings are not loaded yet", () => {
    const before = baseState();
    const after: FakeState = {
      ...before,
      settings: { loaded: false, starredMarketCoins: ["bitcoin"] },
    };

    runMiddleware([before, after], { type: "MARKET_ADD_STARRED_COINS", payload: "bitcoin" });

    expect(mockedSetKey).toHaveBeenCalledTimes(0);
    expect(mockedSetKey).not.toHaveBeenCalledWith("app", "settings", expect.anything());
  });
});

describe("DBMiddleware - featureFlags branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  it("persists only { overrides, bannerVisible } — never the transient readiness flags", () => {
    const before = baseState();
    const after: FakeState = {
      ...before,
      featureFlags: {
        overrides: { mockFeature: { enabled: true } },
        bannerVisible: false,
        remoteFlagsReady: true,
        cachedFlagsSettled: true,
      },
    };

    runMiddleware([before, after], { type: "FEATURE_FLAGS_SET_OVERRIDE" });

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "featureFlags", {
      overrides: after.featureFlags.overrides,
      bannerVisible: false,
    });

    const persisted = mockedSetKey.mock.calls[0][2] as Record<string, unknown>;
    expect(persisted).not.toHaveProperty("remoteFlagsReady");
    expect(persisted).not.toHaveProperty("cachedFlagsSettled");
  });
});

describe("DBMiddleware - largeScreenUpsellModal branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  it("persists largeScreenUpsellModal under app/largeScreenUpsellModal on largeScreenUpsellModal/* actions", () => {
    const state: FakeState = {
      ...baseState(),
      largeScreenUpsellModal: { retriesModal: 2, lastSeenAt: 1_720_000_000_000 },
    };

    runMiddleware([state, state], {
      type: `${LARGE_SCREEN_UPSELL_MODAL}/recordUpsellModalDisplay`,
      payload: 1_720_000_000_000,
    });

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", LARGE_SCREEN_UPSELL_MODAL, {
      retriesModal: 2,
      lastSeenAt: 1_720_000_000_000,
    });
  });
});

describe("DBMiddleware - payCard branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  const payCardState: FakeState = {
    ...baseState(),
    payCardFeatureTour: { hasSeenFeatureTour: true },
    payCardBalance: { balanceFilter: "ethereum/erc20/usd__coin" },
    payCardLoginIntro: { hasSeenLoginIntro: true },
    payCardOnboardingWidget: {
      hasCompletedOnboarding: true,
      analyticsCardId: null,
      reportedAnalyticsMilestones: [],
      hasReadCardAccount: false,
    },
  };

  const payCardBlob = {
    hasSeenFeatureTour: true,
    balanceFilter: "ethereum/erc20/usd__coin",
    hasSeenLoginIntro: true,
    hasCompletedOnboarding: true,
    analyticsCardId: null,
    reportedAnalyticsMilestones: [],
    hasReadCardAccount: false,
  };

  it.each([
    "payCardFeatureTour/markPayCardFeatureTourSeen",
    "payCardBalance/setPayCardBalanceFilter",
    "payCardLoginIntro/markPayCardLoginIntroSeen",
    "payCardOnboardingWidget/markCardOnboardingCompleted",
  ])("persists the composed payCard blob on %s", actionType => {
    runMiddleware([payCardState, payCardState], { type: actionType });

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "payCard", payCardBlob);
  });
});

describe("DBMiddleware - receiveVerifyHint branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  const seenState: FakeState = {
    ...baseState(),
    receiveVerifyHint: { hasSeenReceiveVerifyHint: true },
  };

  it.each([
    "receiveVerifyHint/markReceiveVerifyHintSeen",
    "receiveVerifyHint/resetReceiveVerifyHintSeen",
  ])("persists the hint under its own receiveVerifyHint key on %s", actionType => {
    runMiddleware([seenState, seenState], { type: actionType });

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "receiveVerifyHint", {
      hasSeenReceiveVerifyHint: true,
    });
  });

  it("leaves the hint out of the payCard blob", () => {
    runMiddleware([seenState, seenState], {
      type: "payCardFeatureTour/markPayCardFeatureTourSeen",
    });

    expect(mockedSetKey).toHaveBeenCalledWith(
      "app",
      "payCard",
      expect.not.objectContaining({ hasSeenReceiveVerifyHint: expect.anything() }),
    );
  });
});

describe("DBMiddleware - liveConfigOverrides branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  it("persists liveConfigOverrides under app/coinConfigOverrides when the slice reference changes", () => {
    const before = baseState();
    const newOverrides = { config_currency_solana: { token2022Enabled: true } };
    const after: FakeState = {
      ...before,
      liveConfigOverrides: { overrides: newOverrides },
    };

    runMiddleware([before, after], { type: "liveConfigOverrides/setLiveConfigOverride" });

    expect(mockedSetKey).toHaveBeenCalledWith("app", "coinConfigOverrides", {
      overrides: newOverrides,
    });
  });

  it("does not persist when the liveConfigOverrides reference is unchanged", () => {
    const state = baseState();
    runMiddleware([state, state], { type: "liveConfigOverrides/setLiveConfigOverride" });

    expect(mockedSetKey).not.toHaveBeenCalledWith("app", "coinConfigOverrides", expect.anything());
  });

  it("persists an empty overrides map (e.g. after Restore all)", () => {
    const before: FakeState = {
      ...baseState(),
      liveConfigOverrides: {
        overrides: { config_currency_solana: { token2022Enabled: true } },
      },
    };
    const after: FakeState = {
      ...before,
      liveConfigOverrides: { overrides: {} },
    };

    runMiddleware([before, after], {
      type: "liveConfigOverrides/setAllLiveConfigOverrides",
    });

    expect(mockedSetKey).toHaveBeenCalledWith("app", "coinConfigOverrides", { overrides: {} });
  });
});

describe("DBMiddleware - trustchain branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  it("persists the trustchain on TRUSTCHAIN_STORE_* actions when the app is unlocked", () => {
    const state: FakeState = {
      ...baseState(),
      trustchain: { trustchain: { rootId: "root-id" }, memberCredentials: { pubkey: "ab" } },
    };

    runMiddleware([state, state], { type: "TRUSTCHAIN_STORE_IMPORT_STATE" });

    expect(mockedSetKey).toHaveBeenCalledWith("app", "trustchain", state.trustchain);
  });

  it("does not persist the trustchain while the app is locked", () => {
    const state: FakeState = {
      ...baseState(),
      application: { isLocked: true },
      trustchain: { trustchain: null, memberCredentials: { pubkey: "ab" } },
    };

    runMiddleware([state, state], { type: "TRUSTCHAIN_STORE_IMPORT_STATE" });

    expect(mockedSetKey).not.toHaveBeenCalled();
  });
});

// One middleware instance over a store state the actions never change, as after a DevTools jump.
function runActions(state: FakeState, actions: UnknownAction[]) {
  const store = {
    getState: () => state as unknown as State,
    dispatch: jest.fn(),
  } as MiddlewareAPI<Dispatch<UnknownAction>, State>;
  const dispatch = DBMiddleware(store)(jest.fn((action: unknown) => action));
  actions.forEach(action => dispatch(action));
}

describe("DBMiddleware - agent intent identity branch", () => {
  const records = { production: mockAgentIntentIdentityRecord({ trustchain: null }) };
  const write = setAgentIntentIdentityRecord({
    environment: "production",
    record: records.production,
  });
  const stored = { staging: "unreadable", production: mockAgentIntentIdentityRecord() };
  const persisted = { staging: "unreadable", ...records };

  beforeEach(() => {
    mockedSetKey.mockReset();
  });

  it("should persist the records and the unreadable entries once the identity was read", () => {
    runActions(baseState(), [importAgentIntentIdentity(stored), write]);

    expect(mockedSetKey).toHaveBeenCalledTimes(1);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "agentIntentIdentity", persisted);
  });

  it("should persist during an auto-lock, as main still holds the encryption key", () => {
    const state: FakeState = { ...baseState(), application: { isLocked: true } };

    runActions(state, [importAgentIntentIdentity(stored), write]);

    expect(mockedSetKey).toHaveBeenCalledWith("app", "agentIntentIdentity", persisted);
  });

  it("should not persist on the import, which only reads", () => {
    runActions(baseState(), [importAgentIntentIdentity(stored)]);

    expect(mockedSetKey).not.toHaveBeenCalled();
  });

  it("should not persist before the identity was read, as that would overwrite the stored one", () => {
    runActions(baseState(), [write]);

    expect(mockedSetKey).not.toHaveBeenCalled();
  });

  it("should answer the persisted identity from the actions, whatever state DevTools put in the store", () => {
    const store = {
      getState: () => baseState() as unknown as State,
      dispatch: jest.fn(),
    } as MiddlewareAPI<Dispatch<UnknownAction>, State>;
    const dispatch = DBMiddleware(store)(jest.fn((action: unknown) => action));
    dispatch(importAgentIntentIdentity(stored));
    dispatch(write);

    expect(readPersistedAgentIntentIdentity(dispatch)).toEqual(persisted);
  });

  it("should persist what the actions did, whatever state DevTools put in the store", () => {
    const replaced: FakeState = {
      ...baseState(),
      agentIntentIdentity: mockAgentIntentIdentityState({ records: {} }),
    };

    runActions(replaced, [importAgentIntentIdentity(stored), write]);

    expect(mockedSetKey).toHaveBeenCalledWith("app", "agentIntentIdentity", persisted);
  });
});

describe("DBMiddleware - crypto assets cache branch", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
    jest.mocked(persistedCALContentEqual).mockReset().mockReturnValue(false);
  });

  it("persists the CAL token cache on actions of the registered CAL api", () => {
    const persisted: PersistedCAL = { version: 4, tokens: [{ data: usdcToken, timestamp: 0 }] };
    jest.mocked(extractPersistedCALFromState).mockReturnValueOnce(persisted);
    jest.mocked(persistedCALContentEqual).mockReturnValueOnce(false);
    const state = baseState();

    runMiddleware([state, state], cryptoAssetsApi.util.upsertQueryEntries([]));

    expect(mockedSetKey).toHaveBeenCalledWith("app", "cryptoAssets", persisted);
  });

  it("replaces stale tokens on disk when a changed hash evicts every token", () => {
    // A changed hash enters the cache before its eviction removes the tokens
    const staleTokens: PersistedCAL = {
      version: 4,
      tokens: [{ data: usdcToken, timestamp: 0 }],
      hashes: { ethereum: "new-hash" },
    };
    const evicted: PersistedCAL = { version: 4, tokens: [], hashes: { ethereum: "new-hash" } };
    jest
      .mocked(extractPersistedCALFromState)
      .mockReturnValueOnce(staleTokens)
      .mockReturnValueOnce(evicted);
    const state = baseState();

    runMiddleware([state, state], cryptoAssetsApi.util.upsertQueryEntries([]));
    runMiddleware([state, state], cryptoAssetsApi.util.invalidateTags([]));

    expect(mockedSetKey).toHaveBeenLastCalledWith("app", "cryptoAssets", evicted);
  });

  it("does not persist a CAL cache with neither tokens nor hashes", () => {
    jest.mocked(extractPersistedCALFromState).mockReturnValueOnce({ version: 4, tokens: [] });
    const state = baseState();

    runMiddleware([state, state], cryptoAssetsApi.util.upsertQueryEntries([]));

    expect(mockedSetKey).not.toHaveBeenCalled();
  });
});

describe("DBMiddleware - Analytics introduction", () => {
  beforeEach(() => mockedSetKey.mockReset());

  it("should persist the installation-wide dismissal when the introduction is consumed", () => {
    const before = baseState();
    const action = dismissAccountAnalyticsIntroduction();
    const after: FakeState = {
      ...before,
      accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer(
        before.accountAnalyticsIntroduction,
        action,
      ),
    };

    runMiddleware([before, after], action);

    expect(mockedSetKey).toHaveBeenCalledWith("app", "accountAnalyticsIntroduction", {
      hasDismissed: true,
      isEligible: null,
    });
  });

  it("should avoid rewriting storage when dismissal is already consumed", () => {
    const state: FakeState = {
      ...baseState(),
      accountAnalyticsIntroduction: { hasDismissed: true, isEligible: null },
    };

    runMiddleware([state, state], dismissAccountAnalyticsIntroduction());

    expect(mockedSetKey).not.toHaveBeenCalled();
  });

  it("should persist the reset so the introduction shows again after a restart", () => {
    const before: FakeState = {
      ...baseState(),
      accountAnalyticsIntroduction: { hasDismissed: true, isEligible: null },
    };
    const action = resetAccountAnalyticsIntroduction();
    const after: FakeState = {
      ...before,
      accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer(
        before.accountAnalyticsIntroduction,
        action,
      ),
    };

    runMiddleware([before, after], action);

    expect(mockedSetKey).toHaveBeenCalledWith("app", "accountAnalyticsIntroduction", {
      hasDismissed: false,
      isEligible: null,
    });
  });

  it("should avoid rewriting storage when resetting an introduction never dismissed", () => {
    const state = baseState();

    runMiddleware([state, state], resetAccountAnalyticsIntroduction());

    expect(mockedSetKey).not.toHaveBeenCalled();
  });

  it("should persist the eligibility snapshot when it is recorded", () => {
    const before = baseState();
    const action = recordAccountAnalyticsIntroductionEligibility(true);
    const after: FakeState = {
      ...before,
      accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer(
        before.accountAnalyticsIntroduction,
        action,
      ),
    };

    runMiddleware([before, after], action);

    expect(mockedSetKey).toHaveBeenCalledWith("app", "accountAnalyticsIntroduction", {
      hasDismissed: false,
      isEligible: true,
    });
  });

  it("should persist an eligibility forced from the DevTools", () => {
    const before: FakeState = {
      ...baseState(),
      accountAnalyticsIntroduction: { hasDismissed: false, isEligible: true },
    };
    const action = overrideAccountAnalyticsIntroductionEligibility(false);
    const after: FakeState = {
      ...before,
      accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer(
        before.accountAnalyticsIntroduction,
        action,
      ),
    };

    runMiddleware([before, after], action);

    expect(mockedSetKey).toHaveBeenCalledWith("app", "accountAnalyticsIntroduction", {
      hasDismissed: false,
      isEligible: false,
    });
  });

  it("should avoid rewriting storage when the eligibility snapshot already exists", () => {
    const state: FakeState = {
      ...baseState(),
      accountAnalyticsIntroduction: { hasDismissed: false, isEligible: false },
    };

    runMiddleware([state, state], recordAccountAnalyticsIntroductionEligibility(true));

    expect(mockedSetKey).not.toHaveBeenCalled();
  });

  it("should not write restored state back during startup", () => {
    const before = baseState();
    const action = restoreAccountAnalyticsIntroduction({ hasDismissed: true });
    const after: FakeState = {
      ...before,
      accountAnalyticsIntroduction: accountAnalyticsIntroductionSlice.reducer(
        before.accountAnalyticsIntroduction,
        action,
      ),
    };

    runMiddleware([before, after], action);

    expect(mockedSetKey).not.toHaveBeenCalled();
  });
});

const lockedState = (): FakeState => ({ ...baseState(), application: { isLocked: true } });

describe("DBMiddleware - lock gate on encrypted records", () => {
  beforeEach(() => {
    mockedSetKey.mockReset();
    jest.mocked(walletStateExportShouldDiffer).mockReturnValue(true);
    jest.mocked(accountsPersistedStateChanged).mockReturnValue(true);
  });

  afterEach(() => {
    jest.mocked(walletStateExportShouldDiffer).mockReturnValue(false);
    jest.mocked(accountsPersistedStateChanged).mockReturnValue(false);
  });

  it("does not write wallet or accounts while the app is locked", () => {
    const before = lockedState();
    const after: FakeState = { ...before, wallet: { changed: true }, accounts: [] };

    runMiddleware([before, after], { type: "ACCOUNTS_UPDATE" });

    expect(mockedSetKey).not.toHaveBeenCalledWith("app", "wallet", expect.anything());
    expect(mockedSetKey).not.toHaveBeenCalledWith("app", "accounts", expect.anything());
  });

  it("writes wallet and accounts when the app is unlocked", () => {
    const before = baseState();
    const after: FakeState = { ...before, wallet: { changed: true } };

    runMiddleware([before, after], { type: "ACCOUNTS_UPDATE" });

    expect(mockedSetKey).toHaveBeenCalledWith("app", "wallet", after);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "accounts", []);
  });

  it("writes wallet and accounts on the APPLICATION_SET_DATA action that unlocks the app", () => {
    const before = lockedState();
    const after: FakeState = {
      ...before,
      application: { isLocked: false },
      wallet: { changed: true },
    };

    runMiddleware([before, after], { type: "APPLICATION_SET_DATA", payload: { isLocked: false } });

    expect(mockedSetKey).toHaveBeenCalledWith("app", "wallet", after);
    expect(mockedSetKey).toHaveBeenCalledWith("app", "accounts", []);
  });
});
