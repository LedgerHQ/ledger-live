import BigNumber from "bignumber.js";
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
import { replaceAccounts } from "~/actions/accounts";
import type { LiveAppModalParams } from "~/reducers/liveAppModal";
import type { State } from "~/reducers/types";
import useLiveAppModalContentViewModel from "../useLiveAppModalContentViewModel";

const EARN_MANIFEST: LiveAppManifest = {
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
  permissions: ["custom.stake.deposit.estimate"],
  content: { shortDescription: { en: "Earn" }, description: { en: "Earn" } },
};

jest.mock("@ledgerhq/live-common/wallet-api/useLiveAppManifest", () => ({
  useLiveAppManifest: () => EARN_MANIFEST,
}));
jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  useRemoteLiveAppContext: () => ({ state: { isLoading: false } }),
}));
jest.mock("~/analytics/useEarnAppLifecycleMonitoring", () => ({
  useEarnAppLifecycleMonitoring: jest.fn(),
}));
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useFocusEffect: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/families/solana/stakeDepositEstimate", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/solana/stakeDepositEstimate"),
  estimateSolanaStakeDepositMax: jest.fn(),
}));

const METHOD = "custom.stake.deposit.estimate";

const PARAMS: LiveAppModalParams = {
  requestId: "req-estimate",
  manifestId: "earn",
  path: "/",
  title: "Earn",
  useCase: "earn",
};

const solanaAccount = genAccount("modal-stake-deposit", {
  currency: getCryptoCurrencyById("solana"),
  operationsSize: 0,
  subAccountsCount: 0,
});
const ethereumAccount = genAccount("modal-stake-deposit-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 0,
  subAccountsCount: 0,
});

function walletIdOf(accountId: string): string {
  setWalletApiIdForAccountId(accountId);
  return getWalletApiIdFromAccountId(accountId);
}

function walletWith(withFlags: (state: State) => State) {
  return (state: State): State => ({
    ...withFlags(state),
    accounts: { active: [solanaAccount, ethereumAccount] },
  });
}

const flagOn = walletWith(withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }));
const flagOffWithParams = walletWith(
  withFlagOverrides({
    ptxEarnSolStaking: {
      enabled: false,
      params: {
        accountPage: true,
        validators: [{ voteAccount: "ExampleVoteAccountA11111111111111111111111" }],
      },
    },
  }),
);
const flagNotSet = walletWith(withFlagOverrides({}));

function withoutValueOfTheFlag(state: FeatureFlagsState): FeatureFlagsState {
  const resolved = Object.fromEntries(
    Object.entries(state.resolved).filter(([flagId]) => flagId !== "ptxEarnSolStaking"),
  ) as Features;
  return { ...state, resolved };
}

function connectEarnModal(overrideInitialState: (state: State) => State, permissions = [METHOD]) {
  const { result, store } = renderHook(
    () => useLiveAppModalContentViewModel(PARAMS, jest.fn(), null),
    { overrideInitialState },
  );
  return {
    store,
    methods: () => Object.keys(result.current.customHandlers),
    call: (method: string, params: unknown) =>
      connectLiveApp(result.current.customHandlers, permissions).call(method, params),
    estimate: (accountId: string) =>
      connectLiveApp(result.current.customHandlers, permissions).call(METHOD, { accountId }),
  };
}

describe("useLiveAppModalContentViewModel custom.stake.deposit.estimate", () => {
  beforeEach(() => {
    jest.mocked(estimateSolanaStakeDepositMax).mockReset();
  });

  describe("while the ptxEarnSolStaking flag is enabled", () => {
    it("answers the host maximum of a Solana account of the wallet, in lamports", async () => {
      jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("9997696120"));
      const modal = connectEarnModal(flagOn);

      const response = await modal.estimate(walletIdOf(solanaAccount.id));

      expect(response.result).toEqual({ maxAmount: "9997696120" });
      expect(estimateSolanaStakeDepositMax).toHaveBeenCalledWith(solanaAccount);
    });

    it("keeps the handlers of the modal", () => {
      const modal = connectEarnModal(flagOn);

      expect(modal.methods()).toEqual(
        expect.arrayContaining([
          METHOD,
          "custom.liveApp.modal.close",
          "custom.liveApp.modal.getInitialPayload",
          "custom.deeplink.open",
        ]),
      );
    });

    it("rejects an account of another currency, without an estimate", async () => {
      const modal = connectEarnModal(flagOn);

      const response = await modal.estimate(walletIdOf(ethereumAccount.id));

      expect(response.error).toBeDefined();
      expect(response.result).toBeUndefined();
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });

    it("is refused by the server when the manifest has no permission for it", async () => {
      const modal = connectEarnModal(flagOn, ["custom.getFunds"]);

      const response = await modal.estimate(walletIdOf(solanaAccount.id));

      expect(response.error?.data).toMatchObject({ code: "PERMISSION_DENIED" });
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ["is disabled, with the rest of its value set", flagOffWithParams],
    ["is not set, so it has its default", flagNotSet],
  ])("while the ptxEarnSolStaking flag %s", (_state, initialState) => {
    it("has no handler for the method, and answers method not found without an estimate", async () => {
      const modal = connectEarnModal(initialState);

      const response = await modal.estimate(walletIdOf(solanaAccount.id));

      expect(modal.methods()).not.toContain(METHOD);
      expect(response.error?.code).toBe(METHOD_NOT_FOUND);
      expect(response.result).toBeUndefined();
      expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
    });

    it("keeps the other handlers of the modal", () => {
      const modal = connectEarnModal(initialState);

      expect(modal.methods().sort()).toEqual([
        "custom.deeplink.open",
        "custom.liveApp.modal.close",
        "custom.liveApp.modal.getInitialPayload",
        "custom.liveApp.modal.open",
      ]);
    });
  });

  describe("while the modal is open", () => {
    it("has no handler when the state it restored has no value for the flag", () => {
      const modal = connectEarnModal(flagOn);
      expect(modal.methods()).toContain(METHOD);

      act(() => {
        modal.store.dispatch(
          importState(withoutValueOfTheFlag(modal.store.getState().featureFlags)),
        );
      });

      expect(modal.methods()).not.toContain(METHOD);
    });

    it("follows the flag when it is turned off and on again", async () => {
      jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("42"));
      const modal = connectEarnModal(flagOn);
      const setFlag = (value: Features["ptxEarnSolStaking"]) =>
        act(() => {
          const { featureFlags } = modal.store.getState();
          modal.store.dispatch(
            importState({
              ...featureFlags,
              resolved: { ...featureFlags.resolved, ptxEarnSolStaking: value },
            }),
          );
        });
      const accountId = walletIdOf(solanaAccount.id);

      setFlag({ enabled: false });
      expect((await modal.estimate(accountId)).error?.code).toBe(METHOD_NOT_FOUND);

      setFlag({ enabled: true });
      expect((await modal.estimate(accountId)).result).toEqual({ maxAmount: "42" });
    });

    it("serves the accounts that the wallet has at the time of the call", async () => {
      jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("42"));
      const modal = connectEarnModal(flagOn);
      const accountId = walletIdOf(solanaAccount.id);
      expect((await modal.estimate(accountId)).result).toEqual({ maxAmount: "42" });

      act(() => {
        modal.store.dispatch(replaceAccounts([ethereumAccount]));
      });

      expect((await modal.estimate(accountId)).error?.data).toMatchObject({
        code: "ACCOUNT_NOT_FOUND",
      });
    });
  });
});
