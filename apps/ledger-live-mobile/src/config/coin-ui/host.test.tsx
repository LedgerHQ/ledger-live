import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { useRemoteLiveAppManifest } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { AmountStrSchema } from "@domain/entity-account-balance";
import { mockAccountAssetBalance } from "@domain/entity-account-balance/schema.mock";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import { useOpenStakeDrawer } from "LLM/features/Stake";
import { useStake } from "LLM/hooks/useStake/useStake";
import { updateCurrencySettings } from "~/actions/settings";
import { NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import { act, renderHook } from "@tests/test-renderer";
import { coinUIHost } from "./host";

const mockNavigation = { navigate: jest.fn() };
const mockOpenStakeForAccount = jest.fn();
const mockGetCanStakeCurrency = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => mockNavigation,
}));
jest.mock("LLM/features/Stake", () => ({ useOpenStakeDrawer: jest.fn() }));
jest.mock("LLM/hooks/useStake/useStake", () => ({ useStake: jest.fn() }));
jest.mock("@features/platform-account-data", () => ({ useAccountData: jest.fn() }));
jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  useLocalLiveAppManifest: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  useRemoteLiveAppManifest: jest.fn(),
}));

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const mainAccount = {
  ...genAccount("host", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};
const tokenAccount = genTokenAccount(0, mainAccount, mockTokenCurrency());
const account = { ...mainAccount, subAccounts: [tokenAccount] };
const nativeAssetId = CryptoOrTokenCurrencyIdSchema.parse("tron");

const withAccount =
  (extra: Partial<State> = {}) =>
  (state: State): State => ({
    ...state,
    accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
    accounts: { ...state.accounts, active: [account] },
    ...extra,
  });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useRemoteLiveAppManifest).mockReset();
  jest.mocked(useLocalLiveAppManifest).mockReset();
  jest.mocked(useOpenStakeDrawer).mockReturnValue({
    openStakeForAccount: mockOpenStakeForAccount,
    handleOpenStakeDrawer: jest.fn(),
  } as unknown as ReturnType<typeof useOpenStakeDrawer>);
  jest
    .mocked(useStake)
    .mockReturnValue({ getCanStakeCurrency: mockGetCanStakeCurrency } as unknown as ReturnType<
      typeof useStake
    >);
});

describe("coinUIHost navigation", () => {
  const navigate = () =>
    renderHook(() => coinUIHost.useNavigate(), { overrideInitialState: withAccount() }).result
      .current;

  it("starts the earn journey of the legacy account for the earn intent", () => {
    const go = navigate();
    act(() => go({ type: "earn", accountUUID: entry.accountUUID }));

    expect(mockOpenStakeForAccount).toHaveBeenCalledWith(
      expect.objectContaining({ id: account.id }),
    );
  });

  it("opens the stakekit app with the legacy account id for the earnProvider intent", () => {
    jest
      .mocked(useRemoteLiveAppManifest)
      .mockReturnValue({ id: "stakekit", name: "StakeKit" } as never);

    const go = navigate();
    act(() =>
      go({
        type: "earnProvider",
        accountUUID: entry.accountUUID,
        yieldId: "some-yield",
        pendingAction: "CLAIM_REWARDS",
      }),
    );

    expect(mockNavigation.navigate).toHaveBeenCalledWith(ScreenName.PlatformApp, {
      platform: "stakekit",
      name: "StakeKit",
      accountId: account.id,
      yieldId: "some-yield",
      pendingaction: "CLAIM_REWARDS",
    });
  });

  it("falls back to the local stakekit manifest", () => {
    jest
      .mocked(useLocalLiveAppManifest)
      .mockReturnValue({ id: "stakekit-local", name: "StakeKit" } as never);

    const go = navigate();
    act(() => go({ type: "earnProvider", accountUUID: entry.accountUUID, yieldId: "some-yield" }));

    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      ScreenName.PlatformApp,
      expect.objectContaining({ platform: "stakekit-local" }),
    );
  });

  it("does nothing for the earnProvider intent while the stakekit app is unavailable", () => {
    const go = navigate();
    act(() => go({ type: "earnProvider", accountUUID: entry.accountUUID, yieldId: "some-yield" }));

    expect(mockNavigation.navigate).not.toHaveBeenCalled();
  });

  it("opens the receive flow of the account for the receive intent", () => {
    const go = navigate();
    act(() => go({ type: "receive", accountUUID: entry.accountUUID }));

    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      NavigatorName.ReceiveFunds,
      expect.objectContaining({
        params: expect.objectContaining({ accountId: account.id, parentId: undefined }),
      }),
    );
  });

  it("opens the receive flow of the token account for a receive intent with a token", () => {
    const go = navigate();
    act(() =>
      go({
        type: "receive",
        accountUUID: entry.accountUUID,
        tokenId: tokenAccount.token.id,
      }),
    );

    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      NavigatorName.ReceiveFunds,
      expect.objectContaining({
        params: expect.objectContaining({ accountId: tokenAccount.id, parentId: account.id }),
      }),
    );
  });

  it("opens the send flow of the account for the send intent", () => {
    const go = navigate();
    act(() => go({ type: "send", accountUUID: entry.accountUUID }));

    expect(mockNavigation.navigate).toHaveBeenCalledWith(NavigatorName.SendFunds, {
      screen: ScreenName.SendSelectRecipient,
      params: { accountId: account.id, parentId: undefined },
    });
  });

  it.each(["send", "receive"] as const)(
    "does nothing for a %s intent with a token the account does not hold",
    type => {
      const go = navigate();
      act(() =>
        go({
          type,
          accountUUID: entry.accountUUID,
          tokenId: CryptoOrTokenCurrencyIdSchema.parse("tron/trc20/not-held"),
        }),
      );

      expect(mockNavigation.navigate).not.toHaveBeenCalled();
    },
  );

  it("does nothing for an account the entries do not know", () => {
    const unknown = renderHook(() => coinUIHost.useNavigate()).result.current;

    act(() => unknown({ type: "send", accountUUID: entry.accountUUID }));
    act(() => unknown({ type: "earn", accountUUID: entry.accountUUID }));

    expect(mockNavigation.navigate).not.toHaveBeenCalled();
    expect(mockOpenStakeForAccount).not.toHaveBeenCalled();
  });
});

describe("coinUIHost data", () => {
  it("formats an amount in the user's unit of a crypto asset", () => {
    const { result } = renderHook(() => coinUIHost.useFormatAmount());

    expect(
      result.current(nativeAssetId, AmountStrSchema.parse("1500000"), { showCode: true }),
    ).toMatch(/^1\.5\sTRX$/);
  });

  it("follows the unit the user picked for a crypto asset", () => {
    const bitcoin = getCryptoCurrencyById("bitcoin");
    const bitcoinId = CryptoOrTokenCurrencyIdSchema.parse("bitcoin");
    const satoshi = bitcoin.units.at(-1);
    if (!satoshi) throw new Error("bitcoin has no smallest unit");
    const { result, store } = renderHook(() => coinUIHost.useFormatAmount());
    const amount = AmountStrSchema.parse("150000000");
    expect(result.current(bitcoinId, amount)).toBe("1.5");

    act(() => {
      store.dispatch(updateCurrencySettings({ ticker: bitcoin.ticker, patch: { unit: satoshi } }));
    });

    expect(result.current(bitcoinId, amount)).toBe("150,000,000");
  });

  it("returns the empty figure for an asset it has no unit for", () => {
    const { result } = renderHook(() => coinUIHost.useFormatAmount());

    expect(
      result.current(
        CryptoOrTokenCurrencyIdSchema.parse("unknown/erc20/none"),
        AmountStrSchema.parse("42"),
      ),
    ).toBe("–");
  });

  it("follows the discreet mode setting", () => {
    const discreet = (discreetMode: boolean) =>
      renderHook(() => coinUIHost.useDiscreetMode(), {
        overrideInitialState: state => ({
          ...state,
          settings: { ...state.settings, discreetMode },
        }),
      }).result.current;

    expect(discreet(true)).toBe(true);
    expect(discreet(false)).toBe(false);
  });

  it("words the earn action", () => {
    const { result } = renderHook(() => coinUIHost.useEarnLabel());

    expect(["Earn", "Yield"]).toContain(result.current);
  });

  it("builds the address explorer url of the account's network", () => {
    const { result } = renderHook(() => coinUIHost.useAddressExplorerUrl(entry.accountUUID), {
      overrideInitialState: withAccount(),
    });

    expect(result.current("TAddress")).toContain("TAddress");
  });

  it("offers earn when the network can stake and the account can spend", () => {
    mockGetCanStakeCurrency.mockReturnValue(true);
    const balances = { [entry.accountUUID]: [mockAccountAssetBalance({ assetId: "tron" })] };
    const { result } = renderHook(() => coinUIHost.useCanEarn(entry.accountUUID), {
      overrideInitialState: withAccount({
        accountBalances: balances,
      } as unknown as Partial<State>),
    });

    expect(result.current).toBe(true);
    expect(mockGetCanStakeCurrency).toHaveBeenCalledWith(nativeAssetId);
  });

  it("does not offer earn without a spendable balance", () => {
    mockGetCanStakeCurrency.mockReturnValue(true);
    const { result } = renderHook(() => coinUIHost.useCanEarn(entry.accountUUID), {
      overrideInitialState: withAccount(),
    });

    expect(result.current).toBe(false);
  });
});
