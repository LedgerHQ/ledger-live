import { track } from "@shared/analytics";
import { renderHook, act } from "@tests/test-renderer";
import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, DerivationMode, DistributionItem } from "@ledgerhq/types-live";
import { TokenCurrencyIdSchema, type TokenCurrency } from "@domain/entity-currency-token";
import {
  mockBtcCryptoCurrency,
  mockEthCryptoCurrency,
  usdcToken,
} from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { buildCV } from "@domain/entity-market-countervalues/mock";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { countervaluesInitialState } from "@features/platform-market-countervalues";
import { NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import { useAddressesViewModel } from "../useAddressesViewModel";

const mockNavigate = jest.fn();
const mockOpenDrawer = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock("LLM/features/ModularDrawer", () => ({
  ...jest.requireActual("LLM/features/ModularDrawer"),
  useModularDrawerController: () => ({ openDrawer: mockOpenDrawer }),
}));

function withRawAccounts(accounts: Account[]) {
  return {
    overrideInitialState: (state: State): State => ({
      ...state,
      accounts: { ...state.accounts, active: accounts },
    }),
  };
}

function buildDistributionItem(
  currency: DistributionItem["currency"],
  accounts: DistributionItem["accounts"],
): DistributionItem {
  return {
    currency,
    distribution: 1,
    accounts,
    amount: accounts.reduce((sum, a) => sum + a.balance.toNumber(), 0),
    countervalue: 0,
  };
}

const algorandCurrency = getCryptoCurrencyById("algorand");
const usdtEthToken: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_"),
  contractAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  parentCurrencyId: mockEthCryptoCurrency.id,
  tokenType: "erc20",
  name: "Tether USD",
  ticker: "USDT",
  units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
};
const usdtAlgoToken: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("algorand/asa/312769"),
  contractAddress: "312769",
  parentCurrencyId: algorandCurrency.id,
  tokenType: "asa",
  name: "Tether USDt",
  ticker: "USDT",
  units: [{ name: "Tether USDt", code: "USDT", magnitude: 6 }],
};

describe("useAddressesViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("ordering", () => {
    it("shows the 5 highest-balance accounts first, even when the setting orders by name", () => {
      const usd = getFiatCurrencyByTicker("USD");
      const oneBtc = new BigNumber(10).pow(getCryptoCurrencyById("bitcoin").units[0].magnitude);
      const accounts = [2, 6, 1, 5, 3, 4].map(amount => ({
        ...genAccount(`account-holding-${amount}-btc`, {
          currency: mockBtcCryptoCurrency,
          operationsSize: 0,
        }),
        balance: oneBtc.times(amount),
      }));

      const { result } = renderHook(
        () =>
          useAddressesViewModel(
            mockBtcCryptoCurrency,
            buildDistributionItem(mockBtcCryptoCurrency, accounts),
          ),
        {
          overrideInitialState: (state: State): State => ({
            ...state,
            accounts: { ...state.accounts, active: accounts },
            settings: { ...state.settings, orderAccounts: "name|asc" },
            settingsCurrency: { counterValue: usd.ticker },
            countervalues: {
              ...countervaluesInitialState,
              rates: buildCV({
                pair: { from: getCryptoCurrencyById("bitcoin"), to: usd },
                latest: 30_000,
              }),
            },
          }),
        },
      );

      const displayedBtc = result.current.displayedAccounts.map(a =>
        a.balanceAccount.balance.div(oneBtc).toNumber(),
      );
      // Preview: 6, 5, 4, 3, 2 BTC. The 1 BTC account is the only one left out.
      expect(displayedBtc).toEqual([6, 5, 4, 3, 2]);
    });
  });

  describe("displayedAccounts", () => {
    it("returns an empty array when currency or distributionItem is undefined", () => {
      const { result } = renderHook(() => useAddressesViewModel(undefined, undefined));
      expect(result.current.displayedAccounts).toEqual([]);

      const { result: noDistribution } = renderHook(() =>
        useAddressesViewModel(mockBtcCryptoCurrency, undefined),
      );
      expect(noDistribution.current.displayedAccounts).toEqual([]);
    });

    it("returns one tuple per top-level account in the distribution item", () => {
      const btcAccounts = [
        genAccount("bitcoin-0", { currency: mockBtcCryptoCurrency, operationsSize: 0 }),
        genAccount("bitcoin-1", { currency: mockBtcCryptoCurrency, operationsSize: 0 }),
      ];

      const { result } = renderHook(
        () =>
          useAddressesViewModel(
            mockBtcCryptoCurrency,
            buildDistributionItem(mockBtcCryptoCurrency, btcAccounts),
          ),
        withRawAccounts(btcAccounts),
      );

      expect(result.current.displayedAccounts).toHaveLength(2);
      result.current.displayedAccounts.forEach(acc => {
        expect(acc.name).toBeDefined();
        expect(acc.truncatedAddress).toBeDefined();
        expect(acc.balanceAccount).toBe(acc.account);
      });
    });

    it("returns tuples across every network of a multi-network asset", () => {
      const ethAccount = genAccount("usdt-eth", {
        currency: mockEthCryptoCurrency,
        operationsSize: 0,
      });
      const ethSub = genTokenAccount(0, ethAccount, usdtEthToken);
      ethSub.balance = new BigNumber(120_000_000);
      ethAccount.subAccounts = [ethSub];

      const algoAccount = genAccount("usdt-algo", {
        currency: algorandCurrency,
        operationsSize: 0,
      });
      const algoSub = genTokenAccount(0, algoAccount, usdtAlgoToken);
      algoSub.balance = new BigNumber(80_000_000);
      algoAccount.subAccounts = [algoSub];

      const { result } = renderHook(
        () =>
          useAddressesViewModel(
            usdtEthToken,
            buildDistributionItem(usdtEthToken, [ethSub, algoSub]),
          ),
        withRawAccounts([ethAccount, algoAccount]),
      );

      const parentIds = result.current.displayedAccounts.map(a => a.account.id).sort();
      expect(parentIds).toEqual([ethAccount.id, algoAccount.id].sort());
      result.current.displayedAccounts.forEach(entry => {
        expect(entry.balanceAccount.type).toBe("TokenAccount");
      });
    });
  });

  describe("preview cap and See all", () => {
    const buildBtcSetup = (count: number) => {
      const btcAccounts = Array.from({ length: count }, (_, i) =>
        genAccount(`bitcoin-${i}`, { currency: mockBtcCryptoCurrency, operationsSize: 0 }),
      );
      return {
        btcAccounts,
        distributionItem: buildDistributionItem(mockBtcCryptoCurrency, btcAccounts),
      };
    };

    describe("displayedAccounts", () => {
      it("caps displayedAccounts to 5 when more accounts exist", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(7);
        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        expect(result.current.displayedAccounts).toHaveLength(5);
      });
    });

    describe("addressesCount", () => {
      it("returns the total number of accounts (not capped by the preview)", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(8);
        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        expect(result.current.addressesCount).toBe(8);
        expect(result.current.displayedAccounts).toHaveLength(5);
      });

      it("is 0 when distributionItem is undefined", () => {
        const { result } = renderHook(() =>
          useAddressesViewModel(mockBtcCryptoCurrency, undefined),
        );
        expect(result.current.addressesCount).toBe(0);
      });
    });

    describe("hasMore", () => {
      it("is false when there are fewer than 5 accounts", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(4);
        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        expect(result.current.hasMore).toBe(false);
      });

      it("is false when there are exactly 5 accounts (all fit in the preview)", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(5);
        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        expect(result.current.hasMore).toBe(false);
      });

      it("is true when there are more than 5 accounts", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(8);
        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        expect(result.current.hasMore).toBe(true);
      });
    });

    describe("onSeeAll", () => {
      it("opens the all addresses drawer and fires analytics", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(6);

        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        expect(result.current.isAllAddressesDrawerOpen).toBe(false);

        act(() => result.current.onSeeAll());

        expect(result.current.isAllAddressesDrawerOpen).toBe(true);
        expect(mockNavigate).not.toHaveBeenCalled();
        expect(track).toHaveBeenCalledWith("button_clicked", {
          button: "see_all_addresses",
          currency: "bitcoin",
          page: "Asset Detail",
        });
      });

      it("exposes the parent accountIds for the drawer", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(6);

        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        const expectedIds = btcAccounts.map(a => a.id);
        expect(result.current.allAccountIds).toEqual(expect.arrayContaining(expectedIds));
        expect(result.current.allAccountIds).toHaveLength(expectedIds.length);
      });

      it("exposes deduplicated parent accountIds for multi-network tokens", () => {
        const ethAccount = genAccount("usdt-eth", {
          currency: mockEthCryptoCurrency,
          operationsSize: 0,
        });
        const ethSub = genTokenAccount(0, ethAccount, usdtEthToken);
        ethSub.balance = new BigNumber(120_000_000);
        ethAccount.subAccounts = [ethSub];

        const algoAccount = genAccount("usdt-algo", {
          currency: algorandCurrency,
          operationsSize: 0,
        });
        const algoSub = genTokenAccount(0, algoAccount, usdtAlgoToken);
        algoSub.balance = new BigNumber(80_000_000);
        algoAccount.subAccounts = [algoSub];

        const { result } = renderHook(
          () =>
            useAddressesViewModel(
              usdtEthToken,
              buildDistributionItem(usdtEthToken, [ethSub, algoSub]),
            ),
          withRawAccounts([ethAccount, algoAccount]),
        );

        expect(result.current.allAccountIds).toEqual(
          expect.arrayContaining([ethAccount.id, algoAccount.id]),
        );
        expect(result.current.allAccountIds).toHaveLength(2);
      });

      it("does nothing when currency is undefined", () => {
        const { result } = renderHook(() => useAddressesViewModel(undefined, undefined));

        act(() => result.current.onSeeAll());

        expect(result.current.isAllAddressesDrawerOpen).toBe(false);
        expect(mockNavigate).not.toHaveBeenCalled();
        expect(track).not.toHaveBeenCalled();
      });
    });

    describe("closeAllAddressesDrawer", () => {
      it("closes the all addresses drawer", () => {
        const { btcAccounts, distributionItem } = buildBtcSetup(6);

        const { result } = renderHook(
          () => useAddressesViewModel(mockBtcCryptoCurrency, distributionItem),
          withRawAccounts(btcAccounts),
        );

        act(() => result.current.onSeeAll());
        expect(result.current.isAllAddressesDrawerOpen).toBe(true);

        act(() => result.current.closeAllAddressesDrawer());
        expect(result.current.isAllAddressesDrawerOpen).toBe(false);
      });
    });
  });

  describe("onAccountPress", () => {
    it("navigates to the Account screen for a main account and fires analytics", () => {
      const btcAccounts = [
        genAccount("bitcoin-0", { currency: mockBtcCryptoCurrency, operationsSize: 0 }),
      ];

      const { result } = renderHook(
        () =>
          useAddressesViewModel(
            mockBtcCryptoCurrency,
            buildDistributionItem(mockBtcCryptoCurrency, btcAccounts),
          ),
        withRawAccounts(btcAccounts),
      );

      const [data] = result.current.displayedAccounts;
      act(() => result.current.onAccountPress(data));

      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Accounts, {
        screen: ScreenName.Account,
        params: { accountId: btcAccounts[0].id },
      });
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Account",
        currency: "bitcoin",
        chain: "bitcoin",
        page: "Asset Detail",
      });
    });

    it("navigates to the parent account for a token account and tracks the chain", () => {
      const ethAccount = genAccount("usdt-eth", {
        currency: mockEthCryptoCurrency,
        operationsSize: 0,
      });
      const ethSub = genTokenAccount(0, ethAccount, usdtEthToken);
      ethSub.balance = new BigNumber(120_000_000);
      ethAccount.subAccounts = [ethSub];

      const { result } = renderHook(
        () => useAddressesViewModel(usdtEthToken, buildDistributionItem(usdtEthToken, [ethSub])),
        withRawAccounts([ethAccount]),
      );

      const [data] = result.current.displayedAccounts;
      act(() => result.current.onAccountPress(data));

      expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Accounts, {
        screen: ScreenName.Account,
        params: {
          currencyId: mockEthCryptoCurrency.id,
          parentId: ethAccount.id,
          accountId: ethSub.id,
        },
      });
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Account",
        currency: usdtEthToken.id,
        chain: mockEthCryptoCurrency.id,
        page: "Asset Detail",
      });
    });

    it("does nothing when currency is undefined", () => {
      const btcAccount = genAccount("bitcoin-0", {
        currency: mockBtcCryptoCurrency,
        operationsSize: 0,
      });

      const { result } = renderHook(() => useAddressesViewModel(undefined, undefined));

      act(() =>
        result.current.onAccountPress({
          id: btcAccount.id,
          account: btcAccount,
          balanceAccount: btcAccount,
          name: "name",
          tag: undefined,
          truncatedAddress: "addr",
        }),
      );

      expect(mockNavigate).not.toHaveBeenCalled();
      expect(track).not.toHaveBeenCalled();
    });
  });

  describe("onAddAccount", () => {
    it("opens the modular drawer for the add-account flow and fires analytics", () => {
      const btcAccounts = [
        genAccount("bitcoin-0", { currency: mockBtcCryptoCurrency, operationsSize: 0 }),
      ];

      const { result } = renderHook(
        () =>
          useAddressesViewModel(
            mockBtcCryptoCurrency,
            buildDistributionItem(mockBtcCryptoCurrency, btcAccounts),
          ),
        withRawAccounts(btcAccounts),
      );

      act(() => result.current.onAddAccount());

      expect(mockOpenDrawer).toHaveBeenCalledWith({
        currencies: [mockBtcCryptoCurrency.id],
        flow: "add_account",
        source: "Asset Detail",
        areCurrenciesFiltered: true,
        enableAccountSelection: false,
      });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "add_account",
        currency: "bitcoin",
        page: "Asset Detail",
      });
    });

    it("forwards the multi-network ledgerIds list so the network step can be shown", () => {
      const ledgerIds = [usdtEthToken.id, usdtAlgoToken.id];

      const { result } = renderHook(() =>
        useAddressesViewModel(usdtEthToken, undefined, ledgerIds),
      );

      act(() => result.current.onAddAccount());

      expect(mockOpenDrawer).toHaveBeenCalledWith({
        currencies: ledgerIds,
        flow: "add_account",
        source: "Asset Detail",
        areCurrenciesFiltered: true,
        enableAccountSelection: false,
      });
    });

    it("falls back to the currency id when no ledgerIds are provided", () => {
      const { result } = renderHook(() => useAddressesViewModel(usdcToken, undefined));

      act(() => result.current.onAddAccount());

      expect(mockOpenDrawer).toHaveBeenCalledWith({
        currencies: [usdcToken.id],
        flow: "add_account",
        source: "Asset Detail",
        areCurrenciesFiltered: true,
        enableAccountSelection: false,
      });
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "add_account",
        currency: usdcToken.id,
        page: "Asset Detail",
      });
    });

    it("does nothing when currency is undefined", () => {
      const { result } = renderHook(() => useAddressesViewModel(undefined, undefined));

      act(() => result.current.onAddAccount());

      expect(mockOpenDrawer).not.toHaveBeenCalled();
      expect(track).not.toHaveBeenCalled();
    });
  });
});

describe("useAddressesViewModel tag", () => {
  const btcAccount = (derivationMode: DerivationMode): Account => ({
    ...genAccount(`tag-account-${derivationMode}`, {
      currency: mockBtcCryptoCurrency,
      operationsSize: 0,
    }),
    derivationMode,
  });

  const tagsOf = (accounts: Account[]) =>
    renderHook(
      () =>
        useAddressesViewModel(
          mockBtcCryptoCurrency,
          buildDistributionItem(mockBtcCryptoCurrency, accounts),
        ),
      withRawAccounts(accounts),
    ).result.current.displayedAccounts.map(({ tag }) => tag);

  it("tags each account with its address type", () => {
    expect(tagsOf([btcAccount("native_segwit")])).toEqual(["Native segwit"]);
    expect(tagsOf([btcAccount("taproot")])).toEqual(["Taproot"]);
  });

  it("has no tag for an account without a notable address type", () => {
    const ethAccount = genAccount("tag-account-eth", {
      currency: mockEthCryptoCurrency,
      operationsSize: 0,
    });

    const { result } = renderHook(
      () =>
        useAddressesViewModel(
          mockEthCryptoCurrency,
          buildDistributionItem(mockEthCryptoCurrency, [ethAccount]),
        ),
      withRawAccounts([ethAccount]),
    );

    expect(result.current.displayedAccounts.map(({ tag }) => tag)).toEqual([undefined]);
  });
});
