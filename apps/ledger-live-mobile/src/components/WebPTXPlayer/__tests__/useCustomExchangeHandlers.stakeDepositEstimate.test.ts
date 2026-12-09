import BigNumber from "bignumber.js";
import { useNavigation } from "@react-navigation/native";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { estimateSolanaStakeDepositMax } from "@ledgerhq/live-common/families/solana/stakeDepositEstimate";
import {
  connectLiveApp,
  METHOD_NOT_FOUND,
} from "@ledgerhq/live-common/test-helpers/walletApiServer";
import {
  getWalletApiIdFromAccountId,
  setWalletApiIdForAccountId,
} from "@ledgerhq/live-common/wallet-api/converters";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { importState } from "@shared/feature-flags";
import type { FeatureFlagsState, Features } from "@shared/feature-flags";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useCustomExchangeHandlers } from "../CustomHandlers";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: jest.fn(),
  useRoute: jest.fn(() => ({ key: "earn", name: "Earn" })),
}));
jest.mock("@ledgerhq/live-common/wallet-api/Exchange/server", () => ({
  ...jest.requireActual("@ledgerhq/live-common/wallet-api/Exchange/server"),
  handlers: jest.fn(() => ({})),
}));
jest.mock("LLM/features/Stake", () => ({
  useOpenStakeDrawer: () => ({ handleOpenStakeDrawer: jest.fn() }),
}));
jest.mock("~/components/Stake/useStakingDrawer", () => ({
  useStakingDrawer: () => jest.fn(),
}));
jest.mock("~/screens/Swap/LiveApp/hooks/useSyncAccountById", () => ({
  useSyncAccountById: () => jest.fn(),
}));
jest.mock("LLM/features/WalletApiExchange/hooks/useDeviceIntentExchangeEnabled", () => ({
  useDeviceIntentExchangeEnabled: jest.fn(() => false),
}));
jest.mock("@ledgerhq/live-common/families/solana/stakeDepositEstimate", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/solana/stakeDepositEstimate"),
  estimateSolanaStakeDepositMax: jest.fn(),
}));

const METHOD = "custom.stake.deposit.estimate";
const OTHER_METHOD = "custom.getAccountIdFormats";

const earnManifest: LiveAppManifest = {
  id: "earn",
  name: "Earn",
  url: "https://earn.example",
  homepageUrl: "https://earn.example",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  platforms: ["ios", "android"],
  domains: ["https://*"],
  visibility: "complete",
  categories: ["earn"],
  currencies: "*",
  permissions: [METHOD],
  content: { shortDescription: { en: "Earn" }, description: { en: "Earn" } },
};

const solanaAccount = genAccount("stake-deposit", {
  currency: getCryptoCurrencyById("solana"),
  operationsSize: 0,
  subAccountsCount: 0,
});
const ethereumAccount = genAccount("stake-deposit-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 0,
  subAccountsCount: 0,
});

function walletIdOf(accountId: string): string {
  setWalletApiIdForAccountId(accountId);
  return getWalletApiIdFromAccountId(accountId);
}

type InitialState = ReturnType<typeof withFlagOverrides>;

const flagOn = withFlagOverrides({ ptxEarnSolStaking: { enabled: true } });
const flagOffWithParams = withFlagOverrides({
  ptxEarnSolStaking: {
    enabled: false,
    params: {
      accountPage: true,
      validators: [{ voteAccount: "ExampleVoteAccountA11111111111111111111111" }],
    },
  },
});
const flagNotSet = withFlagOverrides({});

function withoutValueOfTheFlag(state: FeatureFlagsState): FeatureFlagsState {
  const resolved = Object.fromEntries(
    Object.entries(state.resolved).filter(([flagId]) => flagId !== "ptxEarnSolStaking"),
  ) as Features;
  return { ...state, resolved };
}

function connectEarnApp(overrideInitialState: InitialState, permissions: string[] = [METHOD]) {
  const { result, store } = renderHook(
    () =>
      useCustomExchangeHandlers({
        manifest: earnManifest,
        accounts: [solanaAccount, ethereumAccount],
        sendAppReady: jest.fn(),
      }),
    { overrideInitialState },
  );
  return {
    store,
    methods: () => Object.keys(result.current),
    call: (method: string, params: unknown) =>
      connectLiveApp(result.current, permissions).call(method, params),
    estimate: (accountId: string) =>
      connectLiveApp(result.current, permissions).call(METHOD, { accountId }),
  };
}

describe("useCustomExchangeHandlers custom.stake.deposit.estimate", () => {
  beforeEach(() => {
    jest.mocked(estimateSolanaStakeDepositMax).mockReset();
    jest.mocked(useNavigation).mockReturnValue({
      navigate: jest.fn(),
      pop: jest.fn(),
      addListener: jest.fn(() => jest.fn()),
      getParent: jest.fn(),
    } as never);
  });

  describe("while the ptxEarnSolStaking flag is enabled", () => {
    it("is one of the handlers of the Earn player", () => {
      const app = connectEarnApp(flagOn);

      expect(app.methods()).toContain(METHOD);
    });

    it("answers the host maximum of a Solana account of the wallet, in lamports", async () => {
      jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("9997696120"));
      const app = connectEarnApp(flagOn);

      const response = await app.estimate(walletIdOf(solanaAccount.id));

      expect(response.result).toEqual({ maxAmount: "9997696120" });
      expect(estimateSolanaStakeDepositMax).toHaveBeenCalledWith(solanaAccount);
    });

    it("rejects an account of another currency, without an estimate", async () => {
      const app = connectEarnApp(flagOn);

      const response = await app.estimate(walletIdOf(ethereumAccount.id));

      expect(response.error).toBeDefined();
      expect(response.result).toBeUndefined();
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });

    it("rejects an id that is not one of the accounts of the wallet", async () => {
      const app = connectEarnApp(flagOn);

      const response = await app.estimate(walletIdOf("js:2:solana:not-in-the-wallet:"));

      expect(response.error?.data).toMatchObject({ code: "ACCOUNT_NOT_FOUND" });
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });

    it("is refused by the server when the manifest has no permission for it", async () => {
      const app = connectEarnApp(flagOn, ["custom.getFunds"]);

      const response = await app.estimate(walletIdOf(solanaAccount.id));

      expect(response.error?.data).toMatchObject({ code: "PERMISSION_DENIED" });
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ["is disabled, with the rest of its value set", flagOffWithParams],
    ["is not set, so it has its default", flagNotSet],
  ])("while the ptxEarnSolStaking flag %s", (_state, initialState) => {
    it("has no handler for the method", () => {
      const app = connectEarnApp(initialState);

      expect(app.methods()).not.toContain(METHOD);
    });

    it("answers method not found, to a manifest that has the permission, without an estimate", async () => {
      const app = connectEarnApp(initialState);

      const response = await app.estimate(walletIdOf(solanaAccount.id));

      expect(response.error?.code).toBe(METHOD_NOT_FOUND);
      expect(response.result).toBeUndefined();
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });

    it("keeps every other handler of the Earn player", () => {
      const handlersWhenOn = connectEarnApp(flagOn).methods();

      expect(connectEarnApp(initialState).methods().sort()).toEqual(
        handlersWhenOn.filter(method => method !== METHOD).sort(),
      );
    });

    it("still answers another custom method", async () => {
      const app = connectEarnApp(initialState, [OTHER_METHOD]);

      const response = await app.call(OTHER_METHOD, { liveAppIds: ["earn"] });

      expect(response.error).toBeUndefined();
      expect(response.result).toEqual({ earn: "encoded" });
    });
  });

  describe("while the app runs", () => {
    it("has no handler when the state it restored has no value for the flag", () => {
      const app = connectEarnApp(flagOn);
      expect(app.methods()).toContain(METHOD);

      act(() => {
        app.store.dispatch(importState(withoutValueOfTheFlag(app.store.getState().featureFlags)));
      });

      expect(app.methods()).not.toContain(METHOD);
    });

    it("follows the flag when it is turned off and on again", async () => {
      jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("42"));
      const app = connectEarnApp(flagOn);
      const setFlag = (value: Features["ptxEarnSolStaking"]) =>
        act(() => {
          const { featureFlags } = app.store.getState();
          app.store.dispatch(
            importState({
              ...featureFlags,
              resolved: { ...featureFlags.resolved, ptxEarnSolStaking: value },
            }),
          );
        });
      const accountId = walletIdOf(solanaAccount.id);

      setFlag({ enabled: false });
      expect((await app.estimate(accountId)).error?.code).toBe(METHOD_NOT_FOUND);

      setFlag({ enabled: true });
      expect((await app.estimate(accountId)).result).toEqual({ maxAmount: "42" });
    });
  });
});
