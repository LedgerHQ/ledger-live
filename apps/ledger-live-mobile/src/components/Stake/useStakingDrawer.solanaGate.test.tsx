import type { NavigationProp, ParamListBase, RouteProp } from "@react-navigation/native";
import type { Account, AccountRaw } from "@ledgerhq/types-live";
import { fromAccountRaw } from "@ledgerhq/ledger-wallet-framework/serialization/account";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  customRenderHookWithLiveAppProvider as renderHook,
  withFlagOverrides,
} from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useStakingDrawer } from "./useStakingDrawer";

jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  getAccountBridge: jest.fn(() => Promise.resolve({})),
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

let fundedAccount: Account;
let emptyAccount: Account;

beforeAll(async () => {
  fundedAccount = await fromAccountRaw(rawSolana);
  emptyAccount = await fromAccountRaw({ ...rawSolana, balance: "0" });
});

const navigation = { navigate: jest.fn() } as unknown as NavigationProp<ParamListBase>;
const parentRoute = { key: "parent", name: "Parent" } as unknown as RouteProp<ParamListBase>;

const SOLANA_ON_EARN = {
  platform: "earn",
  name: "Earn",
  queryParams: { intent: "deposit", cryptoAssetId: "solana" },
};

function hostFlags(
  solStaking?: { enabled: boolean },
  redirects: Record<string, unknown> = { solana: SOLANA_ON_EARN },
) {
  return withFlagOverrides({
    stakePrograms: {
      enabled: true,
      params: { list: ["solana"], redirects },
    } as unknown as Parameters<typeof withFlagOverrides>[0]["stakePrograms"],
    ...(solStaking && { ptxEarnSolStaking: solStaking }),
  });
}

function openStakingOf(account: Account, overrideInitialState: ReturnType<typeof hostFlags>) {
  const { result } = renderHook(
    () => useStakingDrawer({ navigation, parentRoute, alwaysShowNoFunds: false }),
    { overrideInitialState },
  );
  return result.current(account, undefined, "solana");
}

describe("useStakingDrawer for a Solana account that the stake programs redirect to Earn", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("while ptxEarnSolStaking is enabled", () => {
    it.each<[string, Record<string, unknown>]>([
      ["an Earn redirect", { solana: SOLANA_ON_EARN }],
      ["no redirect", {}],
      ["a partner redirect", { solana: { platform: "stakekit", name: "StakeKit" } }],
    ])("opens the Earn deposit of the account with %s", async (_config, redirects) => {
      await openStakingOf(fundedAccount, hostFlags({ enabled: true }, redirects));

      expect(navigation.navigate).toHaveBeenCalledTimes(1);
      expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.Base, {
        screen: NavigatorName.Earn,
        params: {
          screen: ScreenName.Earn,
          platform: "earn",
          params: expect.objectContaining({
            intent: "deposit",
            ledgerAccountId: fundedAccount.id,
          }),
        },
      });
    });
  });

  describe.each([
    ["disabled", hostFlags({ enabled: false })],
    ["not set", hostFlags()],
  ])("while ptxEarnSolStaking is %s", (_state, overrideInitialState) => {
    it("opens the native delegation flow of the account, and no Earn route", async () => {
      await openStakingOf(fundedAccount, overrideInitialState);

      expect(navigation.navigate).toHaveBeenCalledTimes(1);
      expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.Base, {
        screen: NavigatorName.SolanaDelegationFlow,
        drawer: undefined,
        params: {
          screen: ScreenName.SolanaDelegationStarted,
          params: expect.objectContaining({
            accountId: fundedAccount.id,
            delegationAction: { kind: "new" },
            account: fundedAccount,
          }),
        },
      });
    });

    it("opens the No Funds flow when nothing is spendable", async () => {
      await openStakingOf(emptyAccount, overrideInitialState);

      expect(navigation.navigate).toHaveBeenCalledTimes(1);
      expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.Base, {
        screen: NavigatorName.NoFundsFlow,
        drawer: undefined,
        params: {
          screen: ScreenName.NoFunds,
          params: { account: emptyAccount, parentAccount: undefined, entryPoint: undefined },
        },
      });
    });
  });
});
