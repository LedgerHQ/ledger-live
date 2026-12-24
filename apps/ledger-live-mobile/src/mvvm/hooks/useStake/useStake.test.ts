import { useStake } from "LLM/hooks/useStake/useStake";
import BigNumber from "bignumber.js";
import {
  customRenderHookWithLiveAppProvider as renderHook,
  withFlagOverrides,
} from "@tests/test-renderer";
import { accountRawToAccountUserData } from "@ledgerhq/live-common/account/index";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import type { WalletState } from "~/reducers/wallet";

import { AccountRaw, TokenAccount } from "@ledgerhq/types-live";
import { parseAnyAccountId } from "@domain/entity-account";

import { fromAccountRaw } from "@ledgerhq/ledger-wallet-framework/serialization/account";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";

const raw: AccountRaw = {
  id: "js:2:ethereum:0x01:",
  seedIdentifier: "0x01",
  name: "A",
  derivationMode: "",
  index: 0,
  freshAddress: "0x01",
  freshAddressPath: "44'/60'/0'/0/0",
  blockHeight: 8168983,
  operations: [],
  pendingOperations: [],
  currencyId: "ethereum",
  lastSyncDate: "2019-07-17T15:13:30.318Z",
  balance: "1000000000000000000",
};
const rawTron: AccountRaw = {
  id: "js:2:tron:T:",
  seedIdentifier: "T",
  name: "Tron",
  derivationMode: "",
  index: 1,
  freshAddress: "T123",
  freshAddressPath: "44'/60'/0'/0/0",
  blockHeight: 8168983,
  operations: [],
  pendingOperations: [],
  currencyId: "tron",
  lastSyncDate: "2025-07-17T15:13:30.318Z",
  balance: "100000000000000",
};

const rawSolana: AccountRaw = {
  id: "js:2:solana:HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM:solanaMain",
  seedIdentifier: "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM",
  name: "Solana 1",
  derivationMode: "solanaMain",
  index: 0,
  freshAddress: "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM",
  freshAddressPath: "44'/501'/0'",
  blockHeight: 8168983,
  operations: [],
  pendingOperations: [],
  currencyId: "solana",
  lastSyncDate: "2026-11-17T15:13:30.318Z",
  balance: "5000000000",
};

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});
let mockEthereumAccount: Awaited<ReturnType<typeof fromAccountRaw>>;
let mockTronAccount: Awaited<ReturnType<typeof fromAccountRaw>>;
let mockSolanaAccount: Awaited<ReturnType<typeof fromAccountRaw>>;
let mockEmptySolanaAccount: Awaited<ReturnType<typeof fromAccountRaw>>;

beforeAll(async () => {
  mockEthereumAccount = await fromAccountRaw(raw);
  mockTronAccount = await fromAccountRaw(rawTron);
  mockSolanaAccount = await fromAccountRaw(rawSolana);
  mockEmptySolanaAccount = await fromAccountRaw({ ...rawSolana, balance: "0" });
});

const mockUSDTTokenAccount: TokenAccount = {
  type: "TokenAccount",
  id: "js:2:ethereum:0x01:usdt:",
  parentId: "js:2:ethereum:0x01:",
  token: {
    type: "TokenCurrency",
    id: "ethereum/erc20/usd_tether__erc20_",
    contractAddress: "",
    parentCurrencyId: "ethereum",
    tokenType: "",
    name: "",
    ticker: "",
    units: [],
  },
  balance: new BigNumber(0),
  spendableBalance: new BigNumber(0),
  creationDate: new Date(),
  operationsCount: 0,
  operations: [],
  pendingOperations: [],
  balanceHistoryCache: {
    WEEK: { latestDate: null, balances: [] },
    HOUR: { latestDate: null, balances: [] },
    DAY: { latestDate: null, balances: [] },
  },
  swapHistory: [],
};
const mockUSDCTokenAccount: TokenAccount = {
  ...mockUSDTTokenAccount,
  id: "js:2:ethereum:0x01:usdc:",
  token: {
    type: "TokenCurrency",
    id: "ethereum/erc20/usd__coin",
    contractAddress: "",
    parentCurrencyId: "ethereum",
    tokenType: "",
    name: "",
    ticker: "",
    units: [],
  },
  spendableBalance: new BigNumber(123456),
  balance: new BigNumber(123456),
};

const mockUSDSTokenAccount: TokenAccount = {
  ...mockUSDCTokenAccount,
  id: "js:2:ethereum:0x01:usds:",
  parentId: "js:2:ethereum:0x01:",
  type: "TokenAccount",
  token: {
    type: "TokenCurrency",
    id: "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f",
    contractAddress: "",
    parentCurrencyId: "ethereum",
    tokenType: "",
    name: "",
    ticker: "",
    units: [],
  },
};

const walletState: WalletState = {
  accountNames: new Map(),
  walletSync: { walletSyncState: { data: null, version: 0 } },
  nonImportedAccountInfos: [],
  recentAddresses: {},
};

const userData = accountRawToAccountUserData(raw);
const userDataTron = accountRawToAccountUserData(rawTron);

walletState.accountNames.set(parseAnyAccountId(userData.id), userData.name);
walletState.accountNames.set(parseAnyAccountId(userDataTron.id), userDataTron.name);

const feature_stake_programs_params = {
  list: [
    "mantra",
    "xion",
    "ethereum",
    "solana",
    "tezos",
    "cosmos",
    "osmo",
    "celo",
    "near",
    "elrond",
    "persistence",
    "axelar",
    "cardano",
    "dydx",
    "injective",
    "aptos",
  ],
  redirects: {
    tron: {
      platform: "mock-live-app",
      name: "Live App",
      queryParams: {
        yieldId: "native-staking",
      },
    },
    "ethereum/erc20/usd_tether__erc20_": {
      platform: "mock-dapp-v3",
      name: "Dapp v3",
      queryParams: {
        chainId: 1,
      },
    },
    "ethereum/erc20/usd__coin": {
      platform: "mock-dapp-v1",
      name: "Dapp",
      queryParams: {
        chainId: 1,
      },
    },
    "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f": {
      platform: "earn",
      name: "Earn",
      queryParams: {
        intent: "deposit",
        cryptoAssetId: "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f",
      },
    },
  },
};

const feature_stake_programs_json = {
  enabled: true,
  params: feature_stake_programs_params,
} as unknown as Parameters<typeof withFlagOverrides>[0]["stakePrograms"];

const withStakePrograms = withFlagOverrides({ stakePrograms: feature_stake_programs_json });

describe("useStake()", () => {
  it("should return the correct currency ids for staking for natively enabled currencies and for partner supported tokens", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withStakePrograms,
    });

    expect(result.current.enabledCurrencies).toEqual([
      "mantra",
      "xion",
      "ethereum",
      "solana",
      "tezos",
      "cosmos",
      "osmo",
      "celo",
      "near",
      "elrond",
      "persistence",
      "axelar",
      "cardano",
      "dydx",
      "injective",
      "aptos",
    ]);

    expect(result.current.partnerSupportedAssets).toEqual([
      "tron",
      "ethereum/erc20/usd_tether__erc20_",
      "ethereum/erc20/usd__coin",
      "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f",
    ]);
  });

  it("should return the no funds flow for a token account with no funds or the correct v3 dapp navigation params for an account with funds", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withStakePrograms,
    });

    expect(result.current.getRouteParamsForPlatformApp(mockEthereumAccount, walletState)).toEqual(
      null,
    );

    expect(
      result.current.getRouteParamsForPlatformApp(
        mockUSDTTokenAccount,
        walletState,
        mockEthereumAccount,
      ),
    ).toEqual(
      expect.objectContaining({
        navigator: "NoFundsFlow",
        screen: "NoFunds",
      }),
    );

    const mockUSDTAccountWithBalance = {
      ...mockUSDTTokenAccount,
      spendableBalance: new BigNumber(100),
      balance: new BigNumber(100),
    };

    const parentWalletApiAccountId = getWalletApiIdFromAccountId(mockEthereumAccount.id);

    expect(
      result.current.getRouteParamsForPlatformApp(
        mockUSDTAccountWithBalance,
        walletState,
        mockEthereumAccount,
      ),
    ).toEqual(
      expect.objectContaining({
        screen: "PlatformApp",
        params: {
          accountId: parentWalletApiAccountId,
          customDappURL: `https://mockdapp.com/?embed=true&chainId=1&accountId=${parentWalletApiAccountId}`,
          ledgerAccountId: "js:2:ethereum:0x01:usdt:",
          name: "Mock Dapp v3",
          platform: "mock-dapp-v3",
          walletAccountId: "1a536838-dd18-5e39-b13f-0ba422fb395c",
          chainId: 1,
        },
      }),
    );
  });

  it("should return the correct dapp browser v1 navigation params for a given token account", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withStakePrograms,
    });

    expect(
      result.current.getRouteParamsForPlatformApp(
        mockUSDCTokenAccount,
        walletState,
        mockEthereumAccount,
      ),
    ).toEqual(
      expect.objectContaining({
        screen: "PlatformApp",
        params: {
          accountId: "6760dd02-ab43-5c5a-9c7e-c75731580a08",
          customDappURL:
            "https://mockapp.com/?chainId=1&accountId=6760dd02-ab43-5c5a-9c7e-c75731580a08",
          ledgerAccountId: "js:2:ethereum:0x01:usdc:",
          name: "Mock dapp browser v1 app",
          platform: "mock-dapp-v1",
          walletAccountId: "6760dd02-ab43-5c5a-9c7e-c75731580a08",
          chainId: 1,
        },
      }),
    );
  });

  it("should get the correct live app staking route params for a given tron account", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withStakePrograms,
    });

    expect(result.current.getRouteParamsForPlatformApp(mockTronAccount, walletState)).toEqual({
      screen: "PlatformApp",
      params: {
        accountId: "0eda416c-9669-57a2-84f6-741df8c11267",
        customDappURL:
          "https://mock-live-app.com/?yieldId=native-staking&accountId=0eda416c-9669-57a2-84f6-741df8c11267",
        ledgerAccountId: "js:2:tron:T:",
        name: "Mock Live App",
        platform: "mock-live-app",
        walletAccountId: "0eda416c-9669-57a2-84f6-741df8c11267",
        yieldId: "native-staking",
      },
    });
  });

  it("should get earn live app deposit route params for a USDS account with the intent to deposit", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withStakePrograms,
    });

    expect(
      result.current.getRouteParamsForPlatformApp(
        mockUSDSTokenAccount,
        walletState,
        mockEthereumAccount,
      ),
    ).toEqual(
      expect.objectContaining({
        screen: "EarnNavigator",
        params: {
          screen: "Earn",
          platform: "earn",
          params: {
            name: "Mock Earn Live App",
            intent: "deposit",
            platform: "earn",
            accountId: "b166652b-2771-5ed3-a4b1-f13917ddb3c1",
            cryptoAssetId:
              "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f",
            customDappURL:
              "https://earn-live-app.com/?intent=deposit&cryptoAssetId=ethereum%2Ferc20%2Fusds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f&accountId=b166652b-2771-5ed3-a4b1-f13917ddb3c1",
            ledgerAccountId: "js:2:ethereum:0x01:usds:",
            parentAccountId: "38161079-22bd-58c4-8438-f39775016cb2",
            walletAccountId: "b166652b-2771-5ed3-a4b1-f13917ddb3c1",
          },
        },
      }),
    );
  });

  it("explicit cryptoAssetId argument is used in earn navigation params when no queryParam value exists", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withFlagOverrides({
        stakePrograms: {
          ...feature_stake_programs_json,
          params: {
            ...feature_stake_programs_params,
            redirects: {
              ...feature_stake_programs_params.redirects,
              "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f": {
                platform: "earn",
                name: "Earn",
                queryParams: { intent: "deposit" }, // no cryptoAssetId in queryParams
              },
            },
          },
        } as unknown as Parameters<typeof withFlagOverrides>[0]["stakePrograms"],
      }),
    });

    const explicitCryptoAssetId = "ethereum/erc20/some-token";

    expect(
      result.current.getRouteParamsForPlatformApp(
        mockUSDSTokenAccount,
        walletState,
        mockEthereumAccount,
        explicitCryptoAssetId,
      ),
    ).toEqual(
      expect.objectContaining({
        screen: "EarnNavigator",
        params: expect.objectContaining({
          params: expect.objectContaining({
            cryptoAssetId: explicitCryptoAssetId,
          }),
        }),
      }),
    );
  });

  const solanaOnEarn = {
    stakePrograms: {
      ...feature_stake_programs_json,
      params: {
        ...feature_stake_programs_params,
        redirects: {
          ...feature_stake_programs_params.redirects,
          solana: {
            platform: "earn",
            name: "Earn",
            queryParams: { intent: "deposit", cryptoAssetId: "solana" },
          },
        },
      },
    } as unknown as Parameters<typeof withFlagOverrides>[0]["stakePrograms"],
  };

  it.each<[string, Record<string, unknown>]>([
    ["no redirect", {}],
    ["a partner redirect", { solana: { platform: "stakekit", name: "StakeKit" } }],
    [
      "an Earn redirect whose manifest is missing",
      { solana: { platform: "earn-stg-eks", name: "Earn" } },
    ],
  ])(
    "answers the Earn deposit of a Solana account with %s while ptxEarnSolStaking is enabled",
    (_config, redirects) => {
      const { result } = renderHook(() => useStake(), {
        overrideInitialState: withFlagOverrides({
          stakePrograms: {
            enabled: true,
            params: { list: ["solana"], redirects },
          } as unknown as Parameters<typeof withFlagOverrides>[0]["stakePrograms"],
          ptxEarnSolStaking: { enabled: true },
        }),
      });

      expect(
        result.current.getRouteParamsForPlatformApp(mockSolanaAccount, walletState),
      ).toMatchObject({
        screen: "EarnNavigator",
        params: {
          platform: "earn",
          params: {
            intent: "deposit",
            cryptoAssetId: "solana",
            ledgerAccountId: mockSolanaAccount.id,
          },
        },
      });
    },
  );

  describe.each([
    ["disabled", withFlagOverrides({ ...solanaOnEarn, ptxEarnSolStaking: { enabled: false } })],
    ["not set", withFlagOverrides(solanaOnEarn)],
  ])("a Solana account with the Earn redirect, while ptxEarnSolStaking is %s", (_state, state) => {
    it("answers no Earn route: the account takes its native staking flow", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: state });

      expect(
        result.current.getRouteParamsForPlatformApp(mockSolanaAccount, walletState),
      ).toBeNull();
    });

    it("answers the No Funds flow when nothing is spendable, as it does with the redirect", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: state });

      expect(
        result.current.getRouteParamsForPlatformApp(mockEmptySolanaAccount, walletState),
      ).toEqual({
        navigator: "NoFundsFlow",
        screen: "NoFunds",
        params: { account: mockEmptySolanaAccount, parentAccount: undefined },
      });
    });

    it("sees SOL as a native staking currency only, and the other redirects as they are", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: state });

      expect(result.current.getCanStakeUsingPlatformApp("solana")).toBe(false);
      expect(result.current.getCanStakeUsingLedgerLive("solana")).toBe(true);
      expect(result.current.partnerSupportedAssets).toEqual([
        "tron",
        "ethereum/erc20/usd_tether__erc20_",
        "ethereum/erc20/usd__coin",
        "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f",
      ]);
    });
  });

  describe("a Solana account with the Earn redirect", () => {
    const withSolanaRedirect = withFlagOverrides({
      ...solanaOnEarn,
      ptxEarnSolStaking: { enabled: true },
    });

    it("answers the Earn deposit of that account, with the account in the route", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: withSolanaRedirect });

      const route = result.current.getRouteParamsForPlatformApp(mockSolanaAccount, walletState);

      expect(route).toEqual(
        expect.objectContaining({
          screen: "EarnNavigator",
          params: expect.objectContaining({
            screen: "Earn",
            platform: "earn",
            params: expect.objectContaining({
              platform: "earn",
              intent: "deposit",
              cryptoAssetId: "solana",
              ledgerAccountId: mockSolanaAccount.id,
              accountId: expect.any(String),
              walletAccountId: expect.any(String),
            }),
          }),
        }),
      );
    });

    it("keeps the asset the caller asks to deposit", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: withSolanaRedirect });

      const route = result.current.getRouteParamsForPlatformApp(
        mockSolanaAccount,
        walletState,
        undefined,
        "ethereum/erc20/usd__coin",
      );

      expect(route).toEqual(
        expect.objectContaining({
          params: expect.objectContaining({
            params: expect.objectContaining({ cryptoAssetId: "ethereum/erc20/usd__coin" }),
          }),
        }),
      );
    });

    it("answers the No Funds flow, never the Earn deposit, when nothing is spendable", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: withSolanaRedirect });

      const route = result.current.getRouteParamsForPlatformApp(
        mockEmptySolanaAccount,
        walletState,
      );

      expect(route).toEqual({
        navigator: "NoFundsFlow",
        screen: "NoFunds",
        params: { account: mockEmptySolanaAccount, parentAccount: undefined },
      });
    });

    it("sees the redirect as a way to stake, next to the native flow", () => {
      const { result } = renderHook(() => useStake(), { overrideInitialState: withSolanaRedirect });

      expect(result.current.getCanStakeUsingPlatformApp("solana")).toBe(true);
      expect(result.current.getCanStakeUsingLedgerLive("solana")).toBe(true);
    });
  });

  it("explicit cryptoAssetId argument overrides the one from partner queryParams", async () => {
    const { result } = renderHook(() => useStake(), {
      overrideInitialState: withStakePrograms,
    });

    const overriddenCryptoAssetId = "ethereum/erc20/some-other-token";

    const params = result.current.getRouteParamsForPlatformApp(
      mockUSDSTokenAccount,
      walletState,
      mockEthereumAccount,
      overriddenCryptoAssetId,
    );

    expect(params).toEqual(
      expect.objectContaining({
        screen: "EarnNavigator",
        params: expect.objectContaining({
          params: expect.objectContaining({
            cryptoAssetId: overriddenCryptoAssetId, // explicit arg wins over queryParams value
          }),
        }),
      }),
    );
  });
});
