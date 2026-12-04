import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  CryptoCurrencyIdSchema,
  TokenCurrencyIdSchema,
  type TokenCurrency,
} from "@ledgerhq/ledger-wallet-framework/types";
import BigNumber from "bignumber.js";
import { mist, ONE_SUI } from "../constants";
import * as networkModule from "../network";
import { DEFAULT_COIN_TYPE } from "../network/sdk";
import { makeResolvedContext, makeSuiConfig, makeSuiContext } from "../test/context";
import type { SuiOperationExtra } from "../types";
import { createFixtureAccount, createFixtureOperation } from "../types/bridge.fixture";
import { fromOperationExtraRaw, toOperationExtraRaw } from "./formatters";
import {
  makeGetAccountShape,
  revalueStoredStakingOperation,
  revalueStoredStakingOperations,
} from "./synchronisation";

jest.mock("../network", () => {
  const mockGetAccountBalances = jest.fn();
  const mockGetOperations = jest.fn();
  const mockGetStakesRaw = jest.fn();
  return {
    getAccountBalances: mockGetAccountBalances,
    getOperations: mockGetOperations,
    getDelegatedStakes: mockGetStakesRaw,
    createTransaction: jest.fn(),
  };
});

const mockGetUnstakedPrincipal = jest.fn();
jest.mock("../network/sdk", () => ({
  ...jest.requireActual("../network/sdk"),
  getUnstakedPrincipalByDigest: (...args: unknown[]) => mockGetUnstakedPrincipal(...args),
}));

const mockedFindTokenByAddressInCurrency = jest.fn();
setCryptoAssetsStore({
  findTokenByAddressInCurrency: async (address: string, currencyId: string) =>
    mockedFindTokenByAddressInCurrency(address, currencyId),
  findTokenById: async () => undefined,
  getTokensSyncHash: async () => "0",
});

const suiConfig = makeSuiConfig({
  node: {
    graphqlUrl: "https://graphql.mainnet.sui.io/graphql",
    grpcUrl: "https://fullnode.mainnet.sui.io:443",
  },
});
const getAccountShape = makeGetAccountShape(makeSuiContext(suiConfig));

describe("getAccountShape", () => {
  const mockGetAccountBalances = networkModule.getAccountBalances as jest.Mock;
  const mockGetOperations = networkModule.getOperations as jest.Mock;
  const mockGetStakesRaw = networkModule.getDelegatedStakes as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedFindTokenByAddressInCurrency.mockReset();
  });

  it("calls getAccountBalances and getOperations", async () => {
    // GIVEN
    const initialAccount = undefined;
    mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(mockGetAccountBalances).toHaveBeenCalledTimes(1);
    expect(mockGetAccountBalances.mock.lastCall[0]).toEqual(makeResolvedContext(suiConfig));
    expect(mockGetOperations).toHaveBeenCalledTimes(1);
  });

  it("returns an AccountShapeInfo based on getAccountBalances API", async () => {
    // GIVEN
    const initialAccount = undefined;
    const accountBalance = createAccountBalance();
    mockGetAccountBalances.mockResolvedValue([accountBalance]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(shape).toEqual({
      id: "js:2:sui:0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0:sui",
      balance: accountBalance.balance,
      spendableBalance: accountBalance.balance,
      blockHeight: 5,
      operations: [],
      operationsCount: 0,
      suiResources: {
        stakes: [],
        fundsInAddressBalance: new BigNumber(0),
      },
      subAccounts: [],
      syncHash: undefined,
    });
  });

  it("handles balance entirely from address balance (SIP-58, no coin objects)", async () => {
    // GIVEN — all funds are in address balance, coinObjectCount = 0
    const initialAccount = undefined;
    const accountBalance = createAccountBalance({
      balance: new BigNumber(5 * ONE_SUI),
      fundsInAddressBalance: new BigNumber(5 * ONE_SUI),
    });
    mockGetAccountBalances.mockResolvedValue([accountBalance]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN — balance and spendableBalance reflect the full amount
    expect(shape.balance).toEqual(new BigNumber(5 * ONE_SUI));
    expect(shape.spendableBalance).toEqual(new BigNumber(5 * ONE_SUI));
  });

  it("handles mixed balance (coin objects + address balance)", async () => {
    // GIVEN — 6 SUI total: 4 in address balance, 2 in coin objects
    const initialAccount = undefined;
    const accountBalance = createAccountBalance({
      balance: new BigNumber(6 * ONE_SUI),
      fundsInAddressBalance: new BigNumber(4 * ONE_SUI),
    });
    mockGetAccountBalances.mockResolvedValue([accountBalance]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN — totalBalance is the aggregated amount
    expect(shape.balance).toEqual(new BigNumber(6 * ONE_SUI));
    expect(shape.spendableBalance).toEqual(new BigNumber(6 * ONE_SUI));
  });

  it("returns an AccountShapeInfo with operations from initialAccount", async () => {
    // GIVEN
    const extra = { coinType: DEFAULT_COIN_TYPE };
    const initialOperations = [createFixtureOperation({ id: "sui:initial-op-1", extra })];
    const initialAccount = createFixtureAccount({ operations: initialOperations });
    const accountBalance = createAccountBalance();
    mockGetAccountBalances.mockResolvedValue([accountBalance]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(shape.operationsCount).toEqual(1);
    expect(shape.operations).toEqual(expect.arrayContaining(initialOperations));
  });

  it("returns an AccountShapeInfo with operations from getOperations API", async () => {
    // GIVEN
    const initialAccount = createFixtureAccount();
    const accountBalance = createAccountBalance();
    mockGetAccountBalances.mockResolvedValue([accountBalance]);
    const extra = { coinType: DEFAULT_COIN_TYPE };
    const apiOperations = [
      createFixtureOperation({ id: "sui:api-op-1", extra }),
      createFixtureOperation({ id: "sui:api-op-2", extra }),
    ];
    mockGetOperations.mockResolvedValue(apiOperations);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(shape.operationsCount).toEqual(initialAccount.operations.length + apiOperations.length);
    expect(shape.operations).toEqual(expect.arrayContaining(apiOperations));
  });

  it("keeps short-form SUI ops and drops long-form SUI ops on the main account", async () => {
    // GIVEN
    const initialAccount = createFixtureAccount({ operations: [] });
    mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
    const LONG_SUI = "0x0000000000000000000000000000000000000000000000000000000000000002::sui::SUI";
    const shortOp = createFixtureOperation({
      id: "sui:short-form-sui",
      extra: { coinType: DEFAULT_COIN_TYPE },
    });
    const longOp = createFixtureOperation({
      id: "sui:long-form-sui",
      extra: { coinType: LONG_SUI },
    });
    mockGetOperations.mockResolvedValue([shortOp, longOp]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN — only the short-form (canonical) SUI op survives into the main account
    const ids = (shape.operations ?? []).map(op => op.id);
    expect(ids).toContain("sui:short-form-sui");
    expect(ids).not.toContain("sui:long-form-sui");
  });

  // `clearAccount` empties `operations` but keeps `syncHash`, so resuming from it would leave a
  // cleared account holding only what arrived after that point — the full history has to be re-read.
  it("drops the resume point when the account has no operations", async () => {
    // GIVEN
    const initialAccount = createFixtureAccount({ operations: [], syncHash: "0xstale-cursor" });
    mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(mockGetOperations).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(String),
      expect.any(String),
      null,
    );
  });

  // A token-only account has an empty `operations` with its history in the subaccounts, so treating
  // that as "nothing stored" would re-read the whole history on every sync, forever.
  it("resumes from the stored syncHash when only a token subaccount holds operations", async () => {
    // GIVEN
    const initialAccount = createFixtureAccount({
      operations: [],
      syncHash: "0xtoken-cursor",
      subAccounts: [
        {
          type: "TokenAccount",
          id: "js:2:sui:0x1:sui+token",
          operations: [createFixtureOperation({ id: "sui:token-op" })],
          token: { ticker: "USDC", id: "sui/token", contractAddress: "0x9::usdc::USDC" },
        },
      ],
    });
    mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(mockGetOperations).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(String),
      expect.any(String),
      "0xtoken-cursor",
    );
  });

  it("resumes from the stored syncHash, keeps the new operation and advances the cursor", async () => {
    // GIVEN
    const stored = createFixtureOperation({
      id: "sui:stored",
      hash: "stored",
      blockHash: "0xresume-here",
      date: new Date("2026-01-01T00:00:00Z"),
      extra: { coinType: DEFAULT_COIN_TYPE },
    });
    const fresh = createFixtureOperation({
      id: "sui:fresh",
      hash: "fresh",
      blockHash: "0xnewer",
      date: new Date("2026-01-02T00:00:00Z"),
      extra: { coinType: DEFAULT_COIN_TYPE },
    });
    const initialAccount = createFixtureAccount({
      operations: [stored],
      syncHash: "0xresume-here",
    });
    mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
    // The resumed walk replays the saved checkpoint, so the stored operation comes back too.
    mockGetOperations.mockImplementation(async (_context, _id, _address, cursor) =>
      cursor === "0xresume-here" ? [{ ...stored }, fresh] : [],
    );
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(mockGetOperations).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(String),
      expect.any(String),
      "0xresume-here",
    );
    expect(shape.operations?.map(op => op.id)).toEqual(["sui:fresh", "sui:stored"]);
    expect(shape.syncHash).toBe("0xnewer");
  });

  it("handles multiple token balances and creates subAccounts", async () => {
    // GIVEN
    const initialAccount = createFixtureAccount();
    const mainBalance = createAccountBalance({ coinType: DEFAULT_COIN_TYPE });
    const tokenBalance = createAccountBalance({ coinType: "0x123::sui::TEST" });
    mockGetAccountBalances.mockResolvedValue([mainBalance, tokenBalance]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    // WHEN
    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    // THEN
    expect(shape.balance).toEqual(mainBalance.balance);
    expect(shape.subAccounts).toBeInstanceOf(Array);
  });

  it("should build subAccounts from SUI tokens", async () => {
    mockedFindTokenByAddressInCurrency.mockImplementation((address: string, currencyId: string) => {
      if (currencyId !== "sui") {
        return undefined;
      }

      if (address === DEFAULT_COIN_TYPE) {
        return undefined;
      }

      return {
        contractAddress: "0x123",
        countervalueTicker: "TEST",
        id: `sui/coin/${address}`,
        name: "Test Token",
        parentCurrencyId: "sui",
        standard: "SUI-20",
        ticker: "TEST",
        tokenType: "coin",
      } as unknown as TokenCurrency;
    });

    const accountBalanceCoinType = "random coin type 1";
    const accountBalanceCoinType2 = "random coin type 2";
    mockGetAccountBalances.mockResolvedValue([
      createAccountBalance(),
      createAccountBalance({ coinType: accountBalanceCoinType }),
      createAccountBalance({ coinType: accountBalanceCoinType2 }),
    ]);
    mockGetOperations.mockResolvedValue([]);

    const address = "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0";
    const suiAccount = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address,
        initialAccount: undefined,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    expect(suiAccount.subAccounts).toEqual([
      {
        balance: expect.any(BigNumber),
        balanceHistoryCache: {
          DAY: { balances: [], latestDate: null },
          HOUR: { balances: [], latestDate: null },
          WEEK: { balances: [], latestDate: null },
        },
        blockHeight: 5,
        creationDate: expect.any(Date),
        id: `js:2:sui:${address}:sui+sui%2Fcoin%2Frandom%20coin%20type%201`,
        operations: [],
        operationsCount: 0,
        parentId: `js:2:sui:${address}:sui`,
        pendingOperations: [],
        spendableBalance: expect.any(BigNumber),
        swapHistory: [],
        token: {
          contractAddress: "0x123",
          countervalueTicker: "TEST",
          id: `sui/coin/${accountBalanceCoinType}`,
          name: "Test Token",
          parentCurrencyId: "sui",
          standard: "SUI-20",
          ticker: "TEST",
          tokenType: "coin",
        },
        type: "TokenAccount",
      },
      {
        balance: expect.any(BigNumber),
        balanceHistoryCache: {
          DAY: { balances: [], latestDate: null },
          HOUR: { balances: [], latestDate: null },
          WEEK: { balances: [], latestDate: null },
        },
        blockHeight: 5,
        creationDate: expect.any(Date),
        id: `js:2:sui:${address}:sui+sui%2Fcoin%2Frandom%20coin%20type%202`,
        operations: [],
        operationsCount: 0,
        parentId: `js:2:sui:${address}:sui`,
        pendingOperations: [],
        spendableBalance: expect.any(BigNumber),
        swapHistory: [],
        token: {
          contractAddress: "0x123",
          countervalueTicker: "TEST",
          id: `sui/coin/${accountBalanceCoinType2}`,
          name: "Test Token",
          parentCurrencyId: "sui",
          standard: "SUI-20",
          ticker: "TEST",
          tokenType: "coin",
        },
        type: "TokenAccount",
      },
    ]);
  });

  it("finds a leading-zero token by its padded CAL address and attaches its operations", async () => {
    const CETUS =
      "0x06864a6f921804860930db6ddbe2e16acdf8504495ea7481637a1c8b9a8fe54b::cetus::CETUS";
    const CETUS_SHORT =
      "0x6864a6f921804860930db6ddbe2e16acdf8504495ea7481637a1c8b9a8fe54b::cetus::CETUS";
    mockedFindTokenByAddressInCurrency.mockImplementation((address: string) =>
      address === CETUS
        ? ({
            contractAddress: CETUS,
            id: "sui/coin/cetus_token",
            ticker: "CETUS",
            parentCurrencyId: "sui",
            tokenType: "coin",
          } as unknown as TokenCurrency)
        : undefined,
    );
    mockGetAccountBalances.mockResolvedValue([
      createAccountBalance(),
      createAccountBalance({ coinType: CETUS_SHORT, balance: new BigNumber(42) }),
    ]);
    mockGetOperations.mockResolvedValue([
      createFixtureOperation({ id: "sui:cetus-op", extra: { coinType: CETUS_SHORT } }),
    ]);
    mockGetStakesRaw.mockResolvedValue([]);

    const shape = await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount: undefined,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    expect(shape.subAccounts).toHaveLength(1);
    const [cetus] = shape.subAccounts ?? [];
    expect(cetus.type === "TokenAccount" && cetus.token.ticker).toBe("CETUS");
    expect(cetus.balance).toEqual(new BigNumber(42));
    expect(cetus.operations.map(op => op.id)).toEqual(["sui:cetus-op"]);
  });

  it("keeps stored operations whose coin type is padded with leading zeros", async () => {
    const CETUS =
      "0x06864a6f921804860930db6ddbe2e16acdf8504495ea7481637a1c8b9a8fe54b::cetus::CETUS";
    const CETUS_SHORT =
      "0x6864a6f921804860930db6ddbe2e16acdf8504495ea7481637a1c8b9a8fe54b::cetus::CETUS";
    mockedFindTokenByAddressInCurrency.mockImplementation((address: string) => {
      if (address !== CETUS) return undefined;
      const cetus: TokenCurrency = {
        type: "TokenCurrency",
        contractAddress: CETUS,
        id: TokenCurrencyIdSchema.parse("sui/coin/cetus"),
        name: "Cetus",
        ticker: "CETUS",
        units: [{ name: "CETUS", code: "CETUS", magnitude: 9 }],
        parentCurrencyId: CryptoCurrencyIdSchema.parse("sui"),
        tokenType: "coin",
      };
      return cetus;
    });
    mockGetAccountBalances.mockResolvedValue([
      createAccountBalance(),
      createAccountBalance({ coinType: CETUS_SHORT, balance: new BigNumber(42) }),
    ]);
    mockGetStakesRaw.mockResolvedValue([]);
    mockGetOperations.mockResolvedValue([
      createFixtureOperation({ id: "sui:cetus-op", extra: { coinType: CETUS_SHORT } }),
    ]);
    const info = {
      index: 0,
      derivationPath: "44'/784'/0'/0'/0'",
      currency: getCryptoCurrencyById("sui"),
      address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
      derivationMode: "sui" as const,
    };
    const config = { blacklistedTokenIds: [], paginationConfig: {} };
    const first = await getAccountShape({ ...info, initialAccount: undefined }, config);

    const stored = createFixtureAccount({
      operations: first.operations,
      syncHash: first.syncHash,
      subAccounts: (first.subAccounts ?? []).map(sub => ({
        ...sub,
        operations: sub.operations.map(op => ({ ...op, extra: { coinType: CETUS } })),
      })),
    });
    mockGetOperations.mockResolvedValue([]);
    const refreshed = await getAccountShape({ ...info, initialAccount: stored }, config);

    expect(opsOf(refreshed)).toEqual({ "sui/coin/cetus": ["sui:cetus-op"] });
  });

  it("keeps the operations of each of two tokens that share a ticker, from one sync to the next", async () => {
    // USDC and Wormhole's USDC are both `USDC` in CAL
    const USDC = "0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC";
    const WORMHOLE_USDC =
      "0x5d4b302506645c37ff133b98c4b50a5ae14841659738d6d733d59d0d217a93bf::coin::COIN";
    const tokens: Record<string, { id: string; name: string }> = {
      [USDC]: { id: "sui/coin/usdc", name: "USDC" },
      [WORMHOLE_USDC]: { id: "sui/coin/usd_coin_wormhole", name: "USD Coin (Wormhole)" },
    };
    mockedFindTokenByAddressInCurrency.mockImplementation((address: string) =>
      tokens[address]
        ? ({
            contractAddress: address,
            ...tokens[address],
            ticker: "USDC",
            parentCurrencyId: "sui",
            tokenType: "coin",
          } as unknown as TokenCurrency)
        : undefined,
    );
    mockGetAccountBalances.mockResolvedValue([
      createAccountBalance(),
      createAccountBalance({ coinType: USDC, balance: new BigNumber(100) }),
      createAccountBalance({ coinType: WORMHOLE_USDC, balance: new BigNumber(100) }),
    ]);
    mockGetStakesRaw.mockResolvedValue([]);
    const info = {
      index: 0,
      derivationPath: "44'/784'/0'/0'/0'",
      currency: getCryptoCurrencyById("sui"),
      address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
      derivationMode: "sui" as const,
    };
    const config = { blacklistedTokenIds: [], paginationConfig: {} };
    // The first sync has no stored account: each token gets its own operation
    mockGetOperations.mockResolvedValue([
      createFixtureOperation({ id: "sui:usdc-op", extra: { coinType: USDC } }),
      createFixtureOperation({ id: "sui:wormhole-op", extra: { coinType: WORMHOLE_USDC } }),
    ]);
    const first = await getAccountShape({ ...info, initialAccount: undefined }, config);
    const expected = {
      "sui/coin/usdc": ["sui:usdc-op"],
      "sui/coin/usd_coin_wormhole": ["sui:wormhole-op"],
    };
    expect(opsOf(first)).toEqual(expected);

    // Refreshed with what the first one stored, and nothing new: each token keeps its own
    mockGetOperations.mockResolvedValue([]);
    const stored = createFixtureAccount({
      operations: first.operations,
      subAccounts: first.subAccounts,
      syncHash: first.syncHash,
    });
    const second = await getAccountShape({ ...info, initialAccount: stored }, config);
    expect(opsOf(second)).toEqual(expected);
    // ...and on the next refresh too, whatever order the sub-accounts are stored in
    const reordered = createFixtureAccount({
      operations: second.operations,
      subAccounts: [...(second.subAccounts ?? [])].reverse(),
      syncHash: second.syncHash,
    });
    const third = await getAccountShape({ ...info, initialAccount: reordered }, config);
    expect(opsOf(third)).toEqual(expected);
    expect(tokenIdsOf(third)).toEqual(tokenIdsOf(reordered));
    expect(tokenIdsOf(third)).toEqual(tokenIdsOf(second).reverse());
  });

  it("drops the stored operations that belong to another token", async () => {
    const USDC = "0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC";
    const WORMHOLE_USDC =
      "0x5d4b302506645c37ff133b98c4b50a5ae14841659738d6d733d59d0d217a93bf::coin::COIN";
    const tokens: Record<string, { id: string; name: string }> = {
      [USDC]: { id: "sui/coin/usdc", name: "USDC" },
      [WORMHOLE_USDC]: { id: "sui/coin/usd_coin_wormhole", name: "USD Coin (Wormhole)" },
    };
    mockedFindTokenByAddressInCurrency.mockImplementation((address: string) => {
      const token = tokens[address];
      if (!token) return undefined;
      const usdc: TokenCurrency = {
        type: "TokenCurrency",
        contractAddress: address,
        id: TokenCurrencyIdSchema.parse(token.id),
        name: token.name,
        ticker: "USDC",
        units: [{ name: "USDC", code: "USDC", magnitude: 6 }],
        parentCurrencyId: CryptoCurrencyIdSchema.parse("sui"),
        tokenType: "coin",
      };
      return usdc;
    });
    mockGetAccountBalances.mockResolvedValue([
      createAccountBalance(),
      createAccountBalance({ coinType: USDC, balance: new BigNumber(100) }),
      createAccountBalance({ coinType: WORMHOLE_USDC, balance: new BigNumber(100) }),
    ]);
    mockGetStakesRaw.mockResolvedValue([]);
    const info = {
      index: 0,
      derivationPath: "44'/784'/0'/0'/0'",
      currency: getCryptoCurrencyById("sui"),
      address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
      derivationMode: "sui" as const,
    };
    const config = { blacklistedTokenIds: [], paginationConfig: {} };
    mockGetOperations.mockResolvedValue([
      createFixtureOperation({ id: "sui:usdc-op", extra: { coinType: USDC } }),
      createFixtureOperation({ id: "sui:wormhole-op", extra: { coinType: WORMHOLE_USDC } }),
    ]);
    const first = await getAccountShape({ ...info, initialAccount: undefined }, config);
    const wormholeOp = createFixtureOperation({
      id: "sui:wormhole-op",
      extra: { coinType: WORMHOLE_USDC },
    });

    const polluted = createFixtureAccount({
      operations: first.operations,
      syncHash: first.syncHash,
      subAccounts: (first.subAccounts ?? []).map(sub =>
        sub.type === "TokenAccount" && sub.token.id === "sui/coin/usdc"
          ? { ...sub, operations: [...sub.operations, wormholeOp] }
          : sub,
      ),
    });
    mockGetOperations.mockResolvedValue([]);
    const refreshed = await getAccountShape({ ...info, initialAccount: polluted }, config);

    expect(opsOf(refreshed)).toEqual({
      "sui/coin/usdc": ["sui:usdc-op"],
      "sui/coin/usd_coin_wormhole": ["sui:wormhole-op"],
    });
  });

  it("keeps the pending operations of each of two tokens that share a ticker", async () => {
    const USDC = "0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC";
    const WORMHOLE_USDC =
      "0x5d4b302506645c37ff133b98c4b50a5ae14841659738d6d733d59d0d217a93bf::coin::COIN";
    const tokens: Record<string, { id: string; name: string }> = {
      [USDC]: { id: "sui/coin/usdc", name: "USDC" },
      [WORMHOLE_USDC]: { id: "sui/coin/usd_coin_wormhole", name: "USD Coin (Wormhole)" },
    };
    mockedFindTokenByAddressInCurrency.mockImplementation((address: string) =>
      tokens[address]
        ? ({
            contractAddress: address,
            ...tokens[address],
            ticker: "USDC",
            parentCurrencyId: "sui",
            tokenType: "coin",
          } as unknown as TokenCurrency)
        : undefined,
    );
    mockGetAccountBalances.mockResolvedValue([
      createAccountBalance(),
      createAccountBalance({ coinType: USDC, balance: new BigNumber(100) }),
      createAccountBalance({ coinType: WORMHOLE_USDC, balance: new BigNumber(100) }),
    ]);
    mockGetStakesRaw.mockResolvedValue([]);
    mockGetOperations.mockResolvedValue([]);
    const info = {
      index: 0,
      derivationPath: "44'/784'/0'/0'/0'",
      currency: getCryptoCurrencyById("sui"),
      address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
      derivationMode: "sui" as const,
    };
    const config = { blacklistedTokenIds: [], paginationConfig: {} };
    const first = await getAccountShape({ ...info, initialAccount: undefined }, config);

    // Each token has sent something that the node has not confirmed yet (its optimistic operation)
    const stored = createFixtureAccount({
      operations: first.operations,
      syncHash: first.syncHash,
      subAccounts: (first.subAccounts ?? []).map(sub =>
        sub.type === "TokenAccount"
          ? {
              ...sub,
              pendingOperations: [createFixtureOperation({ id: `sui:pending:${sub.token.id}` })],
            }
          : sub,
      ),
    });
    const refreshed = await getAccountShape({ ...info, initialAccount: stored }, config);

    expect(
      Object.fromEntries(
        (refreshed.subAccounts ?? []).flatMap(sub =>
          sub.type === "TokenAccount"
            ? [[sub.token.id, sub.pendingOperations.map(op => op.id)]]
            : [],
        ),
      ),
    ).toEqual({
      "sui/coin/usdc": ["sui:pending:sui/coin/usdc"],
      "sui/coin/usd_coin_wormhole": ["sui:pending:sui/coin/usd_coin_wormhole"],
    });
  });

  it("does not look up native SUI as a token", async () => {
    mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
    mockGetOperations.mockResolvedValue([]);
    mockGetStakesRaw.mockResolvedValue([]);

    await getAccountShape(
      {
        index: 0,
        derivationPath: "44'/784'/0'/0'/0'",
        currency: getCryptoCurrencyById("sui"),
        address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
        initialAccount: undefined,
        derivationMode: "sui",
      },
      { blacklistedTokenIds: [], paginationConfig: {} },
    );

    expect(mockedFindTokenByAddressInCurrency).not.toHaveBeenCalled();
  });

  describe("stakes functionality", () => {
    it("calls getDelegatedStakes with the correct address", async () => {
      // GIVEN
      const address = "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0";
      const initialAccount = undefined;
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue([]);

      // WHEN
      await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address,
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(mockGetStakesRaw).toHaveBeenCalledTimes(1);
      expect(mockGetStakesRaw).toHaveBeenCalledWith(expect.anything(), address);
    });

    it("includes empty stakes in suiResources when no stakes are returned", async () => {
      // GIVEN
      const initialAccount = undefined;
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue([]);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources).toEqual({
        stakes: [],
        fundsInAddressBalance: new BigNumber(0),
      });
    });

    it("includes stakes in suiResources when stakes are returned", async () => {
      // GIVEN
      const initialAccount = undefined;
      const mockStakes = [
        {
          validatorAddress: "0xvalidator1",
          stakes: [
            {
              stakedSuiId: "0xstake1",
              status: "Active" as const,
              estimatedReward: "0",
              principal: mist(1),
              stakeActiveEpoch: "100",
              stakeRequestEpoch: "95",
            },
          ],
        },
        {
          validatorAddress: "0xvalidator2",
          stakes: [
            {
              stakedSuiId: "0xstake2",
              status: "Pending" as const,
              principal: mist(2),
              stakeActiveEpoch: "0",
              stakeRequestEpoch: "100",
            },
          ],
        },
      ];
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue(mockStakes);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources).toEqual({
        stakes: mockStakes,
        fundsInAddressBalance: new BigNumber(0),
      });
    });

    it("handles multiple stakes per validator", async () => {
      // GIVEN
      const initialAccount = undefined;
      const mockStakes = [
        {
          validatorAddress: "0xvalidator1",
          stakes: [
            {
              stakedSuiId: "0xstake1",
              status: "Active" as const,
              estimatedReward: "0",
              principal: mist(1),
              stakeActiveEpoch: "100",
              stakeRequestEpoch: "95",
            },
            {
              stakedSuiId: "0xstake2",
              status: "Active" as const,
              estimatedReward: "0",
              principal: mist(1.5),
              stakeActiveEpoch: "100",
              stakeRequestEpoch: "95",
            },
          ],
        },
      ];
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue(mockStakes);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources?.stakes).toEqual(mockStakes);
      expect(shape.suiResources?.stakes?.[0].stakes).toHaveLength(2);
    });

    it("handles different stake statuses correctly", async () => {
      // GIVEN
      const initialAccount = undefined;
      const mockStakes = [
        {
          validatorAddress: "0xvalidator1",
          stakes: [
            {
              stakedSuiId: "0xactive",
              status: "Active" as const,
              estimatedReward: "0",
              principal: mist(1),
              stakeActiveEpoch: "100",
              stakeRequestEpoch: "95",
            },
            {
              stakedSuiId: "0xpending",
              status: "Pending" as const,
              principal: mist(2),
              stakeActiveEpoch: "0",
              stakeRequestEpoch: "100",
            },
            {
              stakedSuiId: "0xunstaked",
              status: "Unstaked" as const,
              principal: mist(3),
              stakeActiveEpoch: "0",
              stakeRequestEpoch: "0",
            },
          ],
        },
      ];
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue(mockStakes);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources?.stakes).toEqual(mockStakes);
      const stakes = shape.suiResources?.stakes?.[0].stakes || [];
      expect(stakes).toHaveLength(3);
      expect(stakes.find(s => s.stakedSuiId === "0xactive")?.status).toBe("Active");
      expect(stakes.find(s => s.stakedSuiId === "0xpending")?.status).toBe("Pending");
      expect(stakes.find(s => s.stakedSuiId === "0xunstaked")?.status).toBe("Unstaked");
    });

    it("handles getDelegatedStakes throwing an error gracefully", async () => {
      // GIVEN
      const initialAccount = undefined;
      const error = new Error("Network error");
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockRejectedValue(error);

      // WHEN & THEN
      await expect(
        getAccountShape(
          {
            index: 0,
            derivationPath: "44'/784'/0'/0'/0'",
            currency: getCryptoCurrencyById("sui"),
            address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
            initialAccount,
            derivationMode: "sui",
          },
          { blacklistedTokenIds: [], paginationConfig: {} },
        ),
      ).rejects.toThrow("Network error");
    });

    it("preserves existing suiResources when initialAccount has stakes", async () => {
      // GIVEN
      const existingStakes = [
        {
          validatorAddress: "0xexistingValidator",
          stakes: [
            {
              stakedSuiId: "0xexistingStake",
              status: "Active" as const,
              estimatedReward: "0",
              principal: mist(0.5),
              stakeActiveEpoch: "90",
              stakeRequestEpoch: "85",
            },
          ],
        },
      ];
      const initialAccount = createFixtureAccount({
        suiResources: { stakes: existingStakes },
      });
      const newStakes = [
        {
          validatorAddress: "0xnewValidator",
          stakes: [
            {
              stakedSuiId: "0xnewStake",
              status: "Active" as const,
              estimatedReward: "0",
              principal: mist(1),
              stakeActiveEpoch: "100",
              stakeRequestEpoch: "95",
            },
          ],
        },
      ];
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue(newStakes);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources?.stakes).toEqual(newStakes);
      // The new stakes should replace the old ones, not merge
      expect(shape.suiResources?.stakes).not.toEqual(existingStakes);
    });

    it("handles large stake amounts correctly", async () => {
      // GIVEN
      const initialAccount = undefined;
      const mockStakes = [
        {
          validatorAddress: "0xvalidator1",
          stakes: [
            {
              stakedSuiId: "0xlargeStake",
              status: "Active" as const,
              estimatedReward: "0",
              principal: "999999999999999999999999999999",
              stakeActiveEpoch: "1000",
              stakeRequestEpoch: "995",
            },
          ],
        },
      ];
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue(mockStakes);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources?.stakes).toEqual(mockStakes);
      const stake = shape.suiResources?.stakes?.[0].stakes?.[0];
      expect(stake?.principal).toBe("999999999999999999999999999999");
      expect(stake?.stakeActiveEpoch).toBe("1000");
      expect(stake?.stakeRequestEpoch).toBe("995");
    });

    it("handles getDelegatedStakes returning null or undefined", async () => {
      // GIVEN
      const initialAccount = undefined;
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue(null);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.suiResources).toEqual({ stakes: null, fundsInAddressBalance: new BigNumber(0) });
      expect(shape.balance).toEqual(new BigNumber(1000));
    });

    it("counts staked principal and reward in balance but not in spendableBalance", async () => {
      // GIVEN
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue([
        {
          validatorAddress: "0xvalidator1",
          stakes: [
            {
              stakedSuiId: "0xactive",
              status: "Active" as const,
              estimatedReward: "50",
              principal: "200",
              stakeActiveEpoch: "100",
              stakeRequestEpoch: "95",
            },
            {
              stakedSuiId: "0xpending",
              status: "Pending" as const,
              principal: "300",
              stakeActiveEpoch: "0",
              stakeRequestEpoch: "100",
            },
          ],
        },
      ]);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount: undefined,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(shape.spendableBalance).toEqual(new BigNumber(1000));
      expect(shape.balance).toEqual(new BigNumber(1550));
    });

    it("rewrites stored stake operations without refetching them", async () => {
      // GIVEN
      const fee = BigNumber(1_000_000);
      const storedStake = createFixtureOperation({
        id: "stake-op",
        hash: "stake-digest",
        type: "DELEGATE",
        fee,
        value: BigNumber(mist(2)).plus(fee),
        extra: { coinType: DEFAULT_COIN_TYPE, stakedAmount: mist(2) },
      });
      const initialAccount = createFixtureAccount({
        operations: [storedStake],
        syncHash: "stake-digest",
      });
      mockGetAccountBalances.mockResolvedValue([createAccountBalance()]);
      mockGetOperations.mockResolvedValue([]);
      mockGetStakesRaw.mockResolvedValue([]);

      // WHEN
      const shape = await getAccountShape(
        {
          index: 0,
          derivationPath: "44'/784'/0'/0'/0'",
          currency: getCryptoCurrencyById("sui"),
          address: "0x6e143fe0a8ca010a86580dafac44298e5b1b7d73efc345356a59a15f0d7824f0",
          initialAccount,
          derivationMode: "sui",
        },
        { blacklistedTokenIds: [], paginationConfig: {} },
      );

      // THEN
      expect(mockGetOperations).toHaveBeenCalledWith(
        expect.anything(),
        expect.any(String),
        expect.any(String),
        "stake-digest",
      );
      expect(shape.operations).toHaveLength(1);
      expect(shape.operations?.[0].value).toEqual(fee);
    });
  });
});

describe("revalueStoredStakingOperation", () => {
  const fee = BigNumber(1_000_000);

  it("rewrites a stored stake to the gas share of its value", () => {
    const op = createFixtureOperation({
      type: "DELEGATE",
      fee,
      value: BigNumber(mist(2)).plus(fee),
      extra: { stakedAmount: mist(2) },
    });
    expect(revalueStoredStakingOperation(op).value).toEqual(fee);
  });

  it("rewrites a stored sponsored stake to zero", () => {
    const op = createFixtureOperation({
      type: "DELEGATE",
      fee,
      value: BigNumber(mist(2)),
      extra: { stakedAmount: mist(2) },
    });
    expect(revalueStoredStakingOperation(op).value).toEqual(BigNumber(0));
  });

  it("rewrites a stored unstake to the gas minus the reward", () => {
    const reward = BigNumber(500);
    const selfPaid = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: fee.minus(mist(2)).minus(reward),
      extra: { stakedAmount: mist(2) },
    });
    const sponsored = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: BigNumber(mist(-2)).minus(reward),
      extra: { stakedAmount: mist(2) },
    });
    expect(revalueStoredStakingOperation(selfPaid).value).toEqual(fee.minus(reward));
    expect(revalueStoredStakingOperation(sponsored).value).toEqual(reward.negated());
  });

  it("falls back to the fee when the sponsor's gas change was stored as the value", () => {
    const op = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: fee,
      extra: { stakedAmount: mist(2) },
    });
    expect(revalueStoredStakingOperation(op).value).toEqual(fee);
  });

  it("marks a rewritten operation and leaves a marked one unchanged", () => {
    // A marked value may exceed the principal: a sponsored unstake paying a large reward.
    const op = createFixtureOperation({
      type: "UNDELEGATE",
      fee: BigNumber(mist(2)),
      value: BigNumber(mist(-3)),
      extra: { stakedAmount: mist(1), principalExcluded: "true" },
    });
    expect(revalueStoredStakingOperation(op)).toBe(op);

    const legacy = createFixtureOperation({
      type: "DELEGATE",
      fee,
      value: BigNumber(mist(2)).plus(fee),
      extra: { stakedAmount: mist(2) },
    });
    const rewritten = revalueStoredStakingOperation(legacy);
    expect(rewritten.extra).toEqual({ stakedAmount: mist(2), principalExcluded: "true" });
    expect(revalueStoredStakingOperation(rewritten)).toBe(rewritten);
  });

  it("keeps the marker through persistence, so a restart does not rewrite again", () => {
    const op = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: fee.minus(500),
      extra: { stakedAmount: mist(2), principalExcluded: "true" },
    });
    const restored = { ...op, extra: fromOperationExtraRaw(toOperationExtraRaw(op.extra)) };
    expect(revalueStoredStakingOperation(restored).value).toEqual(fee.minus(500));
  });

  it("rewrites a stored stake without principal, and an unstake without principal, to the fee", () => {
    const stake = createFixtureOperation({
      type: "DELEGATE",
      fee,
      value: BigNumber(mist(2)),
      extra: {},
    });
    const unstake = createFixtureOperation({ type: "UNDELEGATE", fee, value: BigNumber(mist(-2)) });
    expect(revalueStoredStakingOperation(stake).value).toEqual(fee);
    expect(revalueStoredStakingOperation(unstake).value).toEqual(fee);
  });

  it("handles a negative net fee", () => {
    const rebate = BigNumber(-10);
    const selfPaid = createFixtureOperation({
      type: "DELEGATE",
      fee: rebate,
      value: BigNumber(mist(2)).plus(rebate),
      extra: { stakedAmount: mist(2) },
    });
    const sponsored = createFixtureOperation({
      type: "DELEGATE",
      fee: rebate,
      value: BigNumber(mist(2)),
      extra: { stakedAmount: mist(2) },
    });
    expect(revalueStoredStakingOperation(selfPaid).value).toEqual(rebate);
    expect(revalueStoredStakingOperation(sponsored).value).toEqual(BigNumber(0));
  });

  it("prefers a refetched unstake principal over the stored one", () => {
    const op = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: fee.minus(mist(3)).minus(500),
      extra: { stakedAmount: mist(1) },
    });
    expect(revalueStoredStakingOperation(op, BigNumber(mist(3))).value).toEqual(fee.minus(500));
    expect(revalueStoredStakingOperation(op, BigNumber(0)).value).toEqual(
      fee.minus(mist(2)).minus(500),
    );
  });

  it("leaves other operations unchanged", () => {
    const out = createFixtureOperation();
    expect(revalueStoredStakingOperation(out)).toBe(out);
  });
});

describe("revalueStoredStakingOperations", () => {
  const resolvedContext = makeResolvedContext(suiConfig);
  const fee = BigNumber(mist(0.01));

  beforeEach(() => {
    mockGetUnstakedPrincipal.mockReset();
  });

  it("adds back every principal an unstake withdrew", async () => {
    // Two 1 SUI stakes withdrawn with a 0.1 SUI reward: stored as -2.09, worth -0.09.
    const op = createFixtureOperation({
      type: "UNDELEGATE",
      hash: "unstake-digest",
      fee,
      value: BigNumber(mist(-2.09)),
      extra: { stakedAmount: mist(1) },
    });
    mockGetUnstakedPrincipal.mockResolvedValueOnce(BigNumber(mist(2)));

    const [revalued] = await revalueStoredStakingOperations(resolvedContext, [op]);

    expect(mockGetUnstakedPrincipal).toHaveBeenCalledWith(resolvedContext, "unstake-digest");
    expect(revalued.value).toEqual(BigNumber(mist(-0.09)));
    expect((revalued.extra as SuiOperationExtra).principalExcluded).toBe("true");
  });

  it("leaves an unstake unmarked when the fetch fails, so the next sync retries", async () => {
    const op = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: BigNumber(mist(-2.09)),
      extra: { stakedAmount: mist(1) },
    });
    mockGetUnstakedPrincipal.mockRejectedValueOnce(new Error("network"));

    const [revalued] = await revalueStoredStakingOperations(resolvedContext, [op]);

    expect(revalued).toBe(op);
  });

  it("fetches only unmarked unstakes and keeps the order", async () => {
    const stake = createFixtureOperation({
      type: "DELEGATE",
      fee,
      value: BigNumber(mist(2)).plus(fee),
      extra: { stakedAmount: mist(2) },
    });
    const marked = createFixtureOperation({
      type: "UNDELEGATE",
      fee,
      value: BigNumber(-500),
      extra: { stakedAmount: mist(1), principalExcluded: "true" },
    });
    const out = createFixtureOperation();

    const revalued = await revalueStoredStakingOperations(resolvedContext, [stake, marked, out]);

    expect(mockGetUnstakedPrincipal).not.toHaveBeenCalled();
    expect(revalued[0].value).toEqual(fee);
    expect(revalued[1]).toBe(marked);
    expect(revalued[2]).toBe(out);
  });
});

/** The ids of the operations of each token sub-account, by token id. */
function opsOf(shape: Awaited<ReturnType<typeof getAccountShape>>) {
  return Object.fromEntries(
    (shape.subAccounts ?? []).flatMap(sub =>
      sub.type === "TokenAccount" ? [[sub.token.id, sub.operations.map(op => op.id)]] : [],
    ),
  );
}

function tokenIdsOf(shape: Awaited<ReturnType<typeof getAccountShape>>) {
  return (shape.subAccounts ?? []).flatMap(sub =>
    sub.type === "TokenAccount" ? [sub.token.id] : [],
  );
}

function createAccountBalance(overrides = {}) {
  return {
    coinType: DEFAULT_COIN_TYPE,
    blockHeight: 10,
    balance: new BigNumber(1000),
    fundsInAddressBalance: new BigNumber(0),
    ...overrides,
  };
}
