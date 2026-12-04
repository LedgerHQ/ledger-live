import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { useAccountData } from "@features/platform-account-data";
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
import { openReceiveFlow } from "LLD/features/Receive";
import { useOpenSendFlow } from "LLD/features/Send/hooks/useOpenSendFlow";
import { useNavigateToStakeForAccount } from "LLD/hooks/useNavigateToStakeForAccount";
import { renderHook, waitFor } from "tests/testSetup";
import { getAccountUrl } from "~/renderer/utils";
import { coinUIHost } from "./host";

const mockNavigate = jest.fn();
const mockGetCanStakeCurrency = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));
jest.mock("LLD/hooks/useNavigateToStakeForAccount");
jest.mock("LLD/hooks/useStake", () => ({
  useStake: () => ({ getCanStakeCurrency: mockGetCanStakeCurrency }),
}));
jest.mock("@features/platform-account-data", () => ({ useAccountData: jest.fn() }));
jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: jest.fn(),
}));
jest.mock("LLD/features/Send/hooks/useOpenSendFlow");
jest.mock("LLD/features/Receive", () => ({
  ...jest.requireActual("LLD/features/Receive"),
  openReceiveFlow: jest.fn(() => () => Promise.resolve()),
}));

const navigateToStakeForAccount = jest.fn();
const openSendFlow = jest.fn();

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const mainAccount = {
  ...genAccount("host", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};
const tokenAccount = genTokenAccount(0, mainAccount, mockTokenCurrency());
const account = { ...mainAccount, subAccounts: [tokenAccount] };
const nativeAssetId = CryptoOrTokenCurrencyIdSchema.parse("tron");
const initialState = {
  accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
  accounts: [account],
};

describe("coinUIHost navigation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useNavigateToStakeForAccount).mockReturnValue({ navigateToStakeForAccount });
    jest.mocked(useOpenSendFlow).mockReturnValue(openSendFlow);
    window.location.hash = "#/account/page?tab=history";
  });

  const setup = () => renderHook(() => coinUIHost.useNavigate(), { initialState }).result.current;

  it("starts the earn journey of the account for the earn intent", () => {
    setup()({ type: "earn", accountUUID: entry.accountUUID, source: "account page" });

    expect(navigateToStakeForAccount).toHaveBeenCalledWith(account, undefined, {
      source: "account page",
      returnTo: "/account/page",
    });
  });

  it("opens the stakekit provider with the legacy account id for the earnProvider intent", () => {
    setup()({
      type: "earnProvider",
      accountUUID: entry.accountUUID,
      yieldId: "some-yield",
      pendingAction: "CLAIM_REWARDS",
    });

    expect(mockNavigate).toHaveBeenCalledWith("/platform/stakekit", {
      state: {
        yieldId: "some-yield",
        pendingaction: "CLAIM_REWARDS",
        accountId: entry.legacyId,
        returnTo: getAccountUrl(entry.legacyId),
      },
    });
  });

  it("opens the receive flow on the account for the receive intent", () => {
    setup()({ type: "receive", accountUUID: entry.accountUUID });

    expect(openReceiveFlow).toHaveBeenCalledWith({ account });
  });

  it("opens the receive flow on the token account for a receive intent with a token", () => {
    setup()({ type: "receive", accountUUID: entry.accountUUID, tokenId: tokenAccount.token.id });

    expect(openReceiveFlow).toHaveBeenCalledWith({ account: tokenAccount, parentAccount: account });
  });

  it("opens the send flow on the account for the send intent", () => {
    setup()({ type: "send", accountUUID: entry.accountUUID });

    expect(openSendFlow).toHaveBeenCalledWith({ account });
  });

  it("opens the send flow on the token account for a send intent with a token", () => {
    setup()({ type: "send", accountUUID: entry.accountUUID, tokenId: tokenAccount.token.id });

    expect(openSendFlow).toHaveBeenCalledWith({ account: tokenAccount, parentAccount: account });
  });

  it.each(["send", "receive"] as const)(
    "does nothing for a %s intent with a token the account does not hold",
    type => {
      setup()({
        type,
        accountUUID: entry.accountUUID,
        tokenId: CryptoOrTokenCurrencyIdSchema.parse("tron/trc20/not-held"),
      });

      expect(openSendFlow).not.toHaveBeenCalled();
      expect(openReceiveFlow).not.toHaveBeenCalled();
    },
  );

  it("does nothing for an account the entries do not know", () => {
    const navigate = renderHook(() => coinUIHost.useNavigate()).result.current;

    navigate({ type: "send", accountUUID: entry.accountUUID });
    navigate({ type: "earnProvider", accountUUID: entry.accountUUID, yieldId: "y" });

    expect(openSendFlow).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe("coinUIHost data", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCryptoAssetsStore).mockReturnValue({
      findTokenById: jest.fn().mockResolvedValue(tokenAccount.token),
      findTokenByAddressInCurrency: jest.fn(),
      getTokensSyncHash: jest.fn(),
    });
  });

  it("formats an amount in the user's unit of a crypto asset", () => {
    const { result } = renderHook(() => coinUIHost.useFormatAmount(), { initialState });

    expect(
      result.current(nativeAssetId, AmountStrSchema.parse("1500000"), { showCode: true }),
    ).toMatch(/^1\.5\sTRX$/);
  });

  it("formats an amount of a token in the unit the token registry gives", async () => {
    const { result } = renderHook(() => coinUIHost.useFormatAmount(), { initialState });
    const tokenId = CryptoOrTokenCurrencyIdSchema.parse(tokenAccount.token.id);
    const magnitude = tokenAccount.token.units[0].magnitude;
    const amount = AmountStrSchema.parse(`1${"0".repeat(magnitude)}`);

    expect(result.current(tokenId, amount)).toBe("–");
    await waitFor(() => expect(result.current(tokenId, amount)).toBe("1"));
  });

  it("returns the empty figure for an asset it has no unit for", () => {
    jest.mocked(getCryptoAssetsStore).mockReturnValue({
      findTokenById: jest.fn().mockResolvedValue(undefined),
      findTokenByAddressInCurrency: jest.fn(),
      getTokensSyncHash: jest.fn(),
    });
    const { result } = renderHook(() => coinUIHost.useFormatAmount(), { initialState });

    expect(
      result.current(
        CryptoOrTokenCurrencyIdSchema.parse("unknown/erc20/none"),
        AmountStrSchema.parse("42"),
      ),
    ).toBe("–");
  });

  it("builds the address explorer url of the account's network", () => {
    const { result } = renderHook(() => coinUIHost.useAddressExplorerUrl(entry.accountUUID), {
      initialState,
    });

    expect(result.current("TAddress")).toContain("TAddress");
  });

  it("offers earn when the network can stake and the account can spend", () => {
    mockGetCanStakeCurrency.mockReturnValue(true);
    const balances = { [entry.accountUUID]: [mockAccountAssetBalance({ assetId: "tron" })] };
    const { result } = renderHook(() => coinUIHost.useCanEarn(entry.accountUUID), {
      initialState: { ...initialState, accountBalances: balances },
    });

    expect(result.current).toBe(true);
    expect(mockGetCanStakeCurrency).toHaveBeenCalledWith(nativeAssetId);
    expect(useAccountData).toHaveBeenCalledWith("balance", entry.accountUUID);
  });

  it("does not offer earn without a spendable balance", () => {
    mockGetCanStakeCurrency.mockReturnValue(true);
    const { result } = renderHook(() => coinUIHost.useCanEarn(entry.accountUUID), { initialState });

    expect(result.current).toBe(false);
  });
});
