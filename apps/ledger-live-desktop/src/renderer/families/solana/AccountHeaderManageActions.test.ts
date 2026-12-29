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

let mockEarnEntry: jest.Mock | undefined;

jest.mock("./useSolanaEarnEntry", () => ({
  useSolanaEarnEntry: () => mockEarnEntry,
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

const nativeModalOpened = (store: ReturnType<typeof renderHook>["store"]) => {
  const { modals } = store.getState();
  return Boolean(
    modals.MODAL_SOLANA_REWARDS_INFO?.isOpened || modals.MODAL_SOLANA_DELEGATE?.isOpened,
  );
};

describe("solana AccountHeaderManageActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEarnEntry = mockStartEarning;
  });

  it.each([
    ["the account page or a modal", undefined],
    ["the stake modal of the Earn dashboard", "Earn Dashboard"],
  ])("sends the Stake action of %s to Earn while the Earn entry is on", (_, source) => {
    const account = fundedAccount();
    const { result, store } = renderHook(() =>
      useManageActions({ account, parentAccount: null, source }),
    );

    act(() => result.current?.[0].onClick());

    expect(mockStartEarning).toHaveBeenCalledTimes(1);
    expect(nativeModalOpened(store)).toBe(false);
  });

  it("opens the native staking modal while the Earn entry is off", () => {
    mockEarnEntry = undefined;
    const account = fundedAccount();
    const { result, store } = renderHook(() => useManageActions({ account, parentAccount: null }));

    act(() => result.current?.[0].onClick());

    expect(mockStartEarning).not.toHaveBeenCalled();
    expect(nativeModalOpened(store)).toBe(true);
  });
});
