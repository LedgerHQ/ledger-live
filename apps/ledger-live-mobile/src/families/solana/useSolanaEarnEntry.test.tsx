import type { AccountRaw } from "@ledgerhq/types-live";
import type { SolanaAccount } from "@ledgerhq/live-common/families/solana/types";
import { fromAccountRaw } from "@ledgerhq/ledger-wallet-framework/serialization/account";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  act,
  customRenderHookWithLiveAppProvider as renderHook,
  withFlagOverrides,
} from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useSolanaEarnEntry } from "./useSolanaEarnEntry";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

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

let account: SolanaAccount;
let emptyAccount: SolanaAccount;

beforeAll(async () => {
  account = (await fromAccountRaw(rawSolana)) as SolanaAccount;
  emptyAccount = (await fromAccountRaw({ ...rawSolana, balance: "0" })) as SolanaAccount;
});

const SOLANA_ON_EARN = {
  platform: "earn",
  name: "Earn",
  queryParams: { intent: "deposit", cryptoAssetId: "solana" },
};

type SolStaking = { enabled: boolean } | "not set";

function startEntry(
  redirects: Record<string, unknown>,
  solStaking: SolStaking = { enabled: true },
  entryAccount: SolanaAccount = account,
) {
  const fallback = jest.fn();
  const { result } = renderHook(() => useSolanaEarnEntry(entryAccount, fallback), {
    overrideInitialState: withFlagOverrides({
      stakePrograms: {
        enabled: true,
        params: { list: ["solana"], redirects },
      } as unknown as Parameters<typeof withFlagOverrides>[0]["stakePrograms"],
      ...(solStaking !== "not set" && { ptxEarnSolStaking: solStaking }),
    }),
  });
  act(() => result.current());
  return fallback;
}

describe("useSolanaEarnEntry", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each<[string, Record<string, unknown>]>([
    ["redirects Solana to Earn", { solana: SOLANA_ON_EARN }],
    ["has no redirect for Solana", {}],
    ["redirects Solana to a partner", { solana: { platform: "stakekit", name: "StakeKit" } }],
  ])("opens the Earn deposit while the flag is on and the config %s", (_config, redirects) => {
    const fallback = startEntry(redirects);

    expect(fallback).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith(
      NavigatorName.Base,
      expect.objectContaining({
        screen: NavigatorName.Earn,
        params: {
          screen: ScreenName.Earn,
          platform: "earn",
          params: expect.objectContaining({
            intent: "deposit",
            cryptoAssetId: "solana",
            ledgerAccountId: account.id,
          }),
        },
      }),
    );
  });

  it("opens the No Funds flow when nothing is spendable", () => {
    const fallback = startEntry({}, { enabled: true }, emptyAccount);

    expect(fallback).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Base, {
      screen: NavigatorName.NoFundsFlow,
      params: { screen: ScreenName.NoFunds, params: { account: emptyAccount } },
    });
  });

  it.each<[string, SolStaking]>([
    ["disabled", { enabled: false }],
    ["not set", "not set"],
  ])("keeps the delegation flow while ptxEarnSolStaking is %s, redirect or not", (_state, flag) => {
    const fallback = startEntry({ solana: SOLANA_ON_EARN }, flag);

    expect(fallback).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
