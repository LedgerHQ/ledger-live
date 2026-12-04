import { renderHook, act } from "@tests/test-renderer";
import { useDetailedAccounts } from "../useDetailedAccounts";
import { mockEthCryptoCurrency } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { ETH_ACCOUNT } from "@ledgerhq/live-common/modularDrawer/__mocks__/accounts.mock";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import BigNumber from "bignumber.js";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import type { Account } from "@ledgerhq/types-live";
import { State } from "~/reducers/types";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
  overrideWithAccounts,
} from "~/families/xrp/__mocks__/account.mock";
import { xrpIouToken, xrpTestnetCurrency } from "~/families/xrp/__mocks__/currency.mock";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

describe("useDetailedAccounts", () => {
  it("should return an empty list when no accounts exist for the asset", () => {
    const { result } = renderHook(() =>
      useDetailedAccounts(mockEthCryptoCurrency, "test_flow", "test_source", undefined),
    );

    expect(result.current.detailedAccounts).toHaveLength(0);
  });

  it("should format balance with currency ticker and fiatValue as non-empty string", () => {
    const { result } = renderHook(
      () => useDetailedAccounts(mockEthCryptoCurrency, "test_flow", "test_source", undefined),
      {
        overrideInitialState: (state: State) => ({
          ...state,
          accounts: { active: [ETH_ACCOUNT] },
        }),
      },
    );

    expect(result.current.detailedAccounts.length).toBeGreaterThan(0);
    const { balance, fiatValue } = result.current.detailedAccounts[0];
    expect(balance).toContain(mockEthCryptoCurrency.ticker);
    expect(fiatValue.trim().length).toBeGreaterThan(0);
  });

  it("should sort accounts by balance descending", () => {
    const highBalanceAccount = {
      ...genAccount("high_balance_eth", { currency: mockEthCryptoCurrency }),
      balance: new BigNumber("1000000000000000000000"),
    };
    const lowBalanceAccount = {
      ...genAccount("low_balance_eth", { currency: mockEthCryptoCurrency }),
      balance: new BigNumber("1"),
    };

    const { result } = renderHook(
      () => useDetailedAccounts(mockEthCryptoCurrency, "test_flow", "test_source", undefined),
      {
        overrideInitialState: (state: State) => ({
          ...state,
          accounts: { active: [lowBalanceAccount, highBalanceAccount] },
        }),
      },
    );

    expect(result.current.accounts).toHaveLength(2);
    expect(
      result.current.accounts[0].account.balance.isGreaterThanOrEqualTo(
        result.current.accounts[1].account.balance,
      ),
    ).toBe(true);
  });

  describe("a frozen XRPL token", () => {
    const frozenHolder: Account = {
      ...XRP_ACCOUNT,
      subAccounts: [makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT)],
    };
    const openHolderBase = genAccount("xrp-2", { currency: xrpTestnetCurrency });
    const openHolder: Account = {
      ...openHolderBase,
      subAccounts: [{ ...XRP_IOU_TOKEN_ACCOUNT, parentId: openHolderBase.id }],
    };
    const withHolders = overrideWithAccounts(frozenHolder, openHolder);

    beforeEach(() => {
      jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
    });

    it("is left out of the send flow", () => {
      const { result } = renderHook(
        () => useDetailedAccounts(xrpIouToken, "send", "test_source", undefined),
        { overrideInitialState: withHolders },
      );

      expect(result.current.accounts.map(({ account }) => account.id)).toEqual([openHolder.id]);
    });

    it("stays in other flows", () => {
      const { result } = renderHook(
        () => useDetailedAccounts(xrpIouToken, "receive", "test_source", undefined),
        { overrideInitialState: withHolders },
      );

      expect(result.current.accounts.map(({ account }) => account.id).sort()).toEqual(
        [frozenHolder.id, openHolder.id].sort(),
      );
    });
  });

  it("should forward account and parentAccount to onAccountSelected", () => {
    const onAccountSelected = jest.fn();
    const { result } = renderHook(
      () =>
        useDetailedAccounts(mockEthCryptoCurrency, "test_flow", "test_source", onAccountSelected),
      {
        overrideInitialState: (state: State) => ({
          ...state,
          accounts: { active: [ETH_ACCOUNT] },
        }),
      },
    );

    const rawAccount = result.current.detailedAccounts[0];

    act(() => {
      result.current.handleAccountSelected(rawAccount);
    });

    expect(onAccountSelected).toHaveBeenCalledWith(rawAccount.account, rawAccount.parentAccount);
  });
});
