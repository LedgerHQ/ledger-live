import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { useSolanaEarnEntry } from "./useSolanaEarnEntry";

const mockNavigate = jest.fn();
const mockGetCanStakeUsingLedgerLive = jest.fn();
const mockGetRouteToPlatformApp = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

// The real navigation hook runs: only what the stake configuration of the wallet answers is set.
jest.mock("LLD/hooks/useStake", () => ({
  useStake: () => ({
    getCanStakeUsingLedgerLive: mockGetCanStakeUsingLedgerLive,
    getRouteToPlatformApp: mockGetRouteToPlatformApp,
  }),
}));

const solana = getCryptoCurrencyById("solana");

function setup(spendableBalance: number) {
  const account = genAccount("solana-earn-entry", { currency: solana });
  account.spendableBalance = new BigNumber(spendableBalance);
  const rendered = renderHook(() => useSolanaEarnEntry(account), {
    initialState: withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
  });
  return { account, ...rendered };
}

describe("useSolanaEarnEntry", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // A funded SOL account listed in stakePrograms, without a usable partner redirect.
    mockGetCanStakeUsingLedgerLive.mockReturnValue(true);
    mockGetRouteToPlatformApp.mockReturnValue(null);
  });

  it("sends a funded account to the Earn deposit of that account, not to the native staking modal", () => {
    const { account, result, store } = setup(1);

    act(() => result.current?.());

    expect(mockNavigate).toHaveBeenCalledWith("/earn", {
      state: {
        intent: "deposit",
        cryptoAssetId: "solana",
        accountId: getWalletApiIdFromAccountId(account.id),
      },
    });
    expect(store.getState().modals.MODAL_START_STAKE?.isOpened).toBeFalsy();
  });

  it("keeps the no-funds handling for an account without funds", () => {
    const { result, store } = setup(0);

    act(() => result.current?.());

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(store.getState().modals.MODAL_NO_FUNDS_STAKE?.isOpened).toBe(true);
    expect(store.getState().modals.MODAL_START_STAKE?.isOpened).toBeFalsy();
  });

  it("follows a usable partner redirect", () => {
    const state = { appId: "earn", customDappUrl: "https://earn.example/", returnTo: "/" };
    mockGetRouteToPlatformApp.mockReturnValue({ pathname: "/earn", state });
    const { result } = setup(1);

    act(() => result.current?.());

    expect(mockNavigate).toHaveBeenCalledWith("/earn", { state });
  });
});
