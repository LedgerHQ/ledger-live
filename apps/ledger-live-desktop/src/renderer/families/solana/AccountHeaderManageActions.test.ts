import BigNumber from "bignumber.js";
import invariant from "invariant";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { act, renderHook } from "tests/testSetup";
import type { StakingAccount } from "@ledgerhq/types-live";
import AccountHeaderManageActions from "./AccountHeaderManageActions";

const mockStartEarning = jest.fn();

// The bridge of a family loads on first use: the check on the account is all this action needs.
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: () => ({ isAccountEmpty: () => false }),
}));

jest.mock("./useSolanaEarnEntry", () => ({
  useSolanaEarnEntry: () => mockStartEarning,
}));

const useManageActions = AccountHeaderManageActions;
invariant(useManageActions, "solana: accountHeaderManageActions required");

function fundedAccount() {
  const account = genAccount("solana-manage-actions", {
    currency: getCryptoCurrencyById("solana"),
  }) as StakingAccount;
  account.balance = new BigNumber(1_000_000_000);
  account.spendableBalance = new BigNumber(1_000_000_000);
  return account;
}

describe("solana AccountHeaderManageActions with the Earn entry on", () => {
  beforeEach(() => jest.clearAllMocks());

  it("sends the Stake button of the account page to Earn", () => {
    const account = fundedAccount();
    const { result } = renderHook(() =>
      useManageActions({ account, parentAccount: null, fromAccountPage: true }),
    );

    act(() => result.current?.[0].onClick());

    expect(mockStartEarning).toHaveBeenCalledTimes(1);
  });

  // The stake modal serves the deep link of an account and the redirect of Earn: both are
  // handoffs to the native staking, which Earn would only send back to itself.
  it.each([
    ["without a source", undefined],
    ["from the Earn dashboard", "Earn Dashboard"],
  ])("keeps the native staking for the stake modal %s", (_, source) => {
    const account = fundedAccount();
    const { result, store } = renderHook(() =>
      useManageActions({ account, parentAccount: null, source }),
    );

    act(() => result.current?.[0].onClick());

    expect(mockStartEarning).not.toHaveBeenCalled();
    const { modals } = store.getState();
    expect(
      modals.MODAL_SOLANA_REWARDS_INFO?.isOpened || modals.MODAL_SOLANA_DELEGATE?.isOpened,
    ).toBe(true);
  });
});
