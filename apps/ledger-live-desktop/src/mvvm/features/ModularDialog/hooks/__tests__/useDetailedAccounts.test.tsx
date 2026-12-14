import React from "react";
import BigNumber from "bignumber.js";
import { renderHook } from "tests/testSetup";
import { parseAnyAccountId } from "@domain/entity-account";
import { INITIAL_STATE } from "~/renderer/reducers/settings";
import { ETH_ACCOUNT } from "../../../__mocks__/accounts.mock";
import { ethereumCurrency } from "../../../__mocks__/useSelectAssetFlow.mock";
import { mockDispatch } from "../../../__tests__/shared";
import { useDetailedAccounts } from "../useDetailedAccounts";
import { setDrawer } from "~/renderer/drawers/Provider";

const mockIsTransferDisabled = jest.fn();

jest.mock("~/renderer/families", () => ({
  ...jest.requireActual("~/renderer/families"),
  useLLDCoinFamily: (family?: string) => ({
    isTransferDisabled: family ? mockIsTransferDisabled : undefined,
  }),
}));

jest.mock("LLD/hooks/redux", () => {
  const actual = jest.requireActual("LLD/hooks/redux");
  return {
    ...actual,
    useDispatch: () => mockDispatch,
  };
});

jest.mock("~/renderer/drawers/Provider", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  setDrawer: jest.fn(),
}));

const renderForFlow = (flow: string) =>
  renderHook(() => useDetailedAccounts(ethereumCurrency), {
    initialState: {
      accounts: [ETH_ACCOUNT],
      modularDialog: {
        flow,
        isDebuggingDuplicates: false,
        source: "",
        isOpen: true,
        dialogParams: null,
      },
    },
  });

describe("useDetailedAccounts", () => {
  it("should return formatted accounts for a crypto currency", () => {
    const asset = ethereumCurrency;
    const { result } = renderHook(() => useDetailedAccounts(asset), {
      ...INITIAL_STATE,
      initialState: {
        accounts: [ETH_ACCOUNT],
        wallet: { accountNames: new Map([[parseAnyAccountId("eth1"), "eth1"]]) },
      },
    });

    expect(result.current.detailedAccounts).toEqual([
      {
        id: ETH_ACCOUNT.id,
        name: "Ethereum 2",
        address: "0x42D9B73CC5087B49B0DB4E505D9C26D1126339ED",
        balance: new BigNumber("12716111724790910655"),
        balanceUnit: {
          code: "ETH",
          magnitude: 18,
          name: "ether",
        },
        cryptoId: "ethereum",
        fiatValue: 0,
        ticker: "ETH",
      },
    ]);
  });

  it("should return onAddAccountClick function that opens the add account drawer", () => {
    jest.mocked(setDrawer).mockClear();
    const asset = ethereumCurrency;
    const { result } = renderHook(() => useDetailedAccounts(asset), {
      ...INITIAL_STATE,
      initialState: {
        accounts: [ETH_ACCOUNT],
        wallet: { accountNames: new Map([[parseAnyAccountId("eth1"), "eth1"]]) },
      },
    });

    const onAddAccountClick = result.current.onAddAccountClick;
    expect(onAddAccountClick).toBeDefined();
    onAddAccountClick();
    expect(setDrawer).toHaveBeenCalledTimes(1);
    expect(jest.mocked(setDrawer).mock.calls[0][1]).toEqual(
      expect.objectContaining({ currency: asset }),
    );
  });

  it("should return accounts for a token currency", () => {
    const asset = ethereumCurrency;
    const { result } = renderHook(() => useDetailedAccounts(asset), {
      ...INITIAL_STATE,
      initialState: {
        accounts: [ETH_ACCOUNT],
        wallet: { accountNames: new Map([[parseAnyAccountId("eth1"), "eth1"]]) },
      },
    });

    expect(result.current.accounts).toEqual([
      {
        account: ETH_ACCOUNT,
        subAccount: null,
      },
    ]);
  });

  describe("when the family disables transfers", () => {
    beforeEach(() => {
      mockIsTransferDisabled.mockReturnValue(true);
    });

    it("hides the account in the send flow", () => {
      const { result } = renderForFlow("send");

      expect(result.current.accounts).toEqual([]);
      expect(mockIsTransferDisabled).toHaveBeenCalledTimes(1);
      expect(mockIsTransferDisabled).toHaveBeenCalledWith(ETH_ACCOUNT, null);
    });

    it("keeps the account in other flows", () => {
      const { result } = renderForFlow("");

      expect(result.current.accounts.map(({ account }) => account.id)).toEqual([ETH_ACCOUNT.id]);
    });
  });
});
