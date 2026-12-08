import React from "react";
import BigNumber from "bignumber.js";
import { render, screen, waitFor, act, withFlagOverrides } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { importState, setOverride } from "@shared/feature-flags";
import type { FeatureFlagsState, Features } from "@shared/feature-flags";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { estimateSolanaStakeDepositMax } from "@ledgerhq/live-common/families/solana/stakeDepositEstimate";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import {
  connectLiveApp,
  METHOD_NOT_FOUND,
} from "@ledgerhq/live-common/test-helpers/walletApiServer";
import {
  getWalletApiIdFromAccountId,
  setWalletApiIdForAccountId,
} from "@ledgerhq/live-common/wallet-api/converters";
import { replaceAccounts } from "~/renderer/actions/accounts";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import {
  useRemoteLiveAppManifest,
  useRemoteLiveAppContext,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { __resetForTests } from "@ledgerhq/live-common/wallet-api/LiveAppModal/registry";
import { setLiveAppModal, type LiveAppModalParams } from "~/renderer/reducers/liveAppModal";
import LiveAppModal from "..";

jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  useLocalLiveAppManifest: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index"),
  useRemoteLiveAppManifest: jest.fn(),
  useRemoteLiveAppContext: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/families/solana/stakeDepositEstimate", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/solana/stakeDepositEstimate"),
  estimateSolanaStakeDepositMax: jest.fn(),
}));

jest.mock("LLD/hooks/useVersionedStakePrograms", () => ({
  useVersionedStakePrograms: jest.fn(() => null),
}));

jest.mock("~/helpers/systemLocale", () => ({
  ...jest.requireActual("~/helpers/systemLocale"),
  getParsedSystemDeviceLocale: jest.fn(() => ({ language: "en", region: "US" })),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

const mockWebviewProps = jest.fn();
jest.mock("~/renderer/components/Web3AppWebview", () => ({
  Web3AppWebview: (props: Record<string, unknown>) => {
    mockWebviewProps(props);
    // A real <webview> so focus handling sees the same element type it does in the app.
    return <webview data-testid="web3-app-webview" />;
  },
}));

jest.mock("~/renderer/components/Web3AppWebview/NetworkError", () => ({
  NetworkErrorScreen: ({ refresh }: { refresh: () => void }) => (
    <button data-testid="network-error" onClick={refresh}>
      retry
    </button>
  ),
}));

const mockedUseLocalLiveAppManifest = jest.mocked(useLocalLiveAppManifest);
const mockedUseRemoteLiveAppManifest = jest.mocked(useRemoteLiveAppManifest);
const mockedUseRemoteLiveAppContext = jest.mocked(useRemoteLiveAppContext);

const mockManifest: LiveAppManifest = {
  id: "test-app",
  author: "Ledger",
  name: "Test Live App",
  url: "https://example.com/app",
  icon: "https://example.com/icon.png",
  homepageUrl: "https://example.com",
  branch: "stable",
  apiVersion: "0.0.1",
  manifestVersion: "1",
  permissions: [],
  domains: ["https://example.com"],
  visibility: "complete",
  categories: [],
  currencies: "*",
  platforms: ["desktop"],
  content: {
    shortDescription: { en: "" },
    description: { en: "" },
  },
};

const baseParams: LiveAppModalParams = {
  requestId: "req-1",
  manifestId: "test-app",
  path: "/some/path",
  title: "Live app title",
  description: "Live app description",
};

function walletIdOf(accountId: string): string {
  setWalletApiIdForAccountId(accountId);
  return getWalletApiIdFromAccountId(accountId);
}

function withoutValueOfTheFlag(state: FeatureFlagsState): FeatureFlagsState {
  return {
    ...state,
    resolved: Object.fromEntries(
      Object.entries(state.resolved).filter(([flagId]) => flagId !== "ptxEarnSolStaking"),
    ) as Features,
  };
}

const handlersOfTheWebview = () => mockWebviewProps.mock.calls.at(-1)?.[0].customHandlers;

describe("LiveAppModal Integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetForTests();
    mockedUseLocalLiveAppManifest.mockReturnValue(undefined);
    mockedUseRemoteLiveAppManifest.mockReturnValue(mockManifest);
    mockedUseRemoteLiveAppContext.mockReturnValue({
      state: { isLoading: false, value: null, error: null },
      provider: "production",
      setProvider: jest.fn(),
      updateManifests: jest.fn(),
    });
  });

  describe("rendering", () => {
    it("should not render a dialog when store is empty", () => {
      render(<LiveAppModal />);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("should render title and description when opened", async () => {
      const { store } = render(<LiveAppModal />);

      act(() => {
        store.dispatch(setLiveAppModal(baseParams));
      });

      await waitFor(() => {
        expect(screen.getByRole("dialog", { name: "Live app title" })).toBeVisible();
      });
      expect(screen.getAllByText("Live app description").length).toBeGreaterThan(0);
      expect(screen.getByTestId("web3-app-webview")).toBeVisible();
    });

    it("should render NetworkErrorScreen when no manifest is available", async () => {
      mockedUseRemoteLiveAppManifest.mockReturnValue(undefined);
      const { store } = render(<LiveAppModal />);

      act(() => {
        store.dispatch(setLiveAppModal(baseParams));
      });

      await waitFor(() => {
        expect(screen.getByTestId("network-error")).toBeVisible();
      });
      expect(screen.queryByTestId("web3-app-webview")).not.toBeInTheDocument();
    });
  });

  describe("webview inputs", () => {
    it("should pass core inputs to the webview", async () => {
      const { store } = render(<LiveAppModal />);

      act(() => {
        store.dispatch(setLiveAppModal(baseParams));
      });

      await waitFor(() => {
        expect(mockWebviewProps).toHaveBeenCalled();
      });
      const lastCall = mockWebviewProps.mock.calls.at(-1)?.[0];
      expect(lastCall.inputs).toEqual(
        expect.objectContaining({
          OS: "web",
          isLiveAppModal: "true",
          liveAppModalRequestId: "req-1",
          countryLocale: "US",
        }),
      );
      expect(typeof lastCall.inputs.lang).toBe("string");
      expect(typeof lastCall.inputs.locale).toBe("string");
      expect(typeof lastCall.inputs.goToURL).toBe("string");
    });

    it("should merge earn extra inputs when useCase is 'earn'", async () => {
      const { store } = render(<LiveAppModal />, {
        initialState: withFlagOverrides({
          lwdWallet40: { enabled: true },
        }),
      });

      act(() => {
        store.dispatch(setLiveAppModal({ ...baseParams, useCase: "earn" }));
      });

      await waitFor(() => {
        expect(mockWebviewProps).toHaveBeenCalled();
      });
      const lastCall = mockWebviewProps.mock.calls.at(-1)?.[0];
      expect(lastCall.inputs).toEqual(
        expect.objectContaining({
          uiVersion: "v1",
          lw40enabled: "true",
          ethDepositCohort: expect.any(String),
        }),
      );
    });
  });

  describe("custom.stake.deposit.estimate", () => {
    const METHOD = "custom.stake.deposit.estimate";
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

    async function openEarnModal(flags: ReturnType<typeof withFlagOverrides>) {
      const view = render(<LiveAppModal />, {
        initialState: { ...flags, accounts: [solanaAccount, ethereumAccount] },
      });
      act(() => {
        view.store.dispatch(setLiveAppModal({ ...baseParams, useCase: "earn" }));
      });
      await waitFor(() => {
        expect(mockWebviewProps).toHaveBeenCalled();
      });
      return {
        ...view,
        methods: () => Object.keys(handlersOfTheWebview()),
        call: (method: string, params: unknown, permissions: string[] = [METHOD]) =>
          connectLiveApp(handlersOfTheWebview(), permissions).call(method, params),
        estimate: (accountId: string) =>
          connectLiveApp(handlersOfTheWebview(), [METHOD]).call(METHOD, { accountId }),
        setFlag: (enabled: boolean) =>
          act(() => {
            view.store.dispatch(setOverride({ key: "ptxEarnSolStaking", value: { enabled } }));
          }),
      };
    }

    describe("while the ptxEarnSolStaking flag is enabled", () => {
      const flagOn = withFlagOverrides({ ptxEarnSolStaking: { enabled: true } });

      it("answers the host maximum of a Solana account of the wallet, in lamports", async () => {
        jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("9997696120"));
        const modal = await openEarnModal(flagOn);

        const response = await modal.estimate(walletIdOf(solanaAccount.id));

        expect(response.result).toEqual({ maxAmount: "9997696120" });
        expect(estimateSolanaStakeDepositMax).toHaveBeenCalledWith(solanaAccount);
      });

      it("keeps the handlers of the modal", async () => {
        const modal = await openEarnModal(flagOn);

        expect(modal.methods()).toEqual(
          expect.arrayContaining([
            METHOD,
            "custom.liveApp.modal.close",
            "custom.liveApp.modal.getInitialPayload",
            "custom.deeplink.open",
          ]),
        );
      });

      it("rejects an account that is not a Solana account of the wallet, without an estimate", async () => {
        const modal = await openEarnModal(flagOn);

        const response = await modal.estimate(walletIdOf(ethereumAccount.id));

        expect(response.error).toBeDefined();
        expect(response.result).toBeUndefined();
        expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
      });

      it("is refused by the server when the manifest has no permission for it", async () => {
        const modal = await openEarnModal(flagOn);

        const response = await modal.call(METHOD, { accountId: walletIdOf(solanaAccount.id) }, [
          "custom.getFunds",
        ]);

        expect(response.error?.data).toMatchObject({ code: "PERMISSION_DENIED" });
        expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
      });
    });

    describe.each([
      [
        "is disabled, with the rest of its value set",
        withFlagOverrides({
          ptxEarnSolStaking: {
            enabled: false,
            params: {
              accountPage: true,
              validators: [{ voteAccount: "ExampleVoteAccountA11111111111111111111111" }],
            },
          },
        }),
      ],
      ["is not set, so it has its default", withFlagOverrides({})],
    ])("while the ptxEarnSolStaking flag %s", (_state, flags) => {
      it("has no handler for the method, and answers method not found without an estimate", async () => {
        const modal = await openEarnModal(flags);

        const response = await modal.estimate(walletIdOf(solanaAccount.id));

        expect(modal.methods()).not.toContain(METHOD);
        expect(response.error?.code).toBe(METHOD_NOT_FOUND);
        expect(response.result).toBeUndefined();
        expect(estimateSolanaStakeDepositMax).not.toHaveBeenCalled();
      });

      it("keeps the other handlers of the modal", async () => {
        const modal = await openEarnModal(flags);

        expect(modal.methods().sort()).toEqual([
          "custom.deeplink.open",
          "custom.liveApp.modal.close",
          "custom.liveApp.modal.getInitialPayload",
          "custom.liveApp.modal.open",
        ]);
      });
    });

    describe("while the modal is open", () => {
      it("has no handler when the state it restored has no value for the flag", async () => {
        const modal = await openEarnModal(
          withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
        );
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
        const modal = await openEarnModal(
          withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
        );
        const accountId = walletIdOf(solanaAccount.id);

        modal.setFlag(false);
        expect((await modal.estimate(accountId)).error?.code).toBe(METHOD_NOT_FOUND);

        modal.setFlag(true);
        expect((await modal.estimate(accountId)).result).toEqual({ maxAmount: "42" });
      });

      it("serves the accounts that the wallet has at the time of the call", async () => {
        jest.mocked(estimateSolanaStakeDepositMax).mockResolvedValue(new BigNumber("42"));
        const modal = await openEarnModal(
          withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }),
        );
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

  // An embedded live app cannot claim keyboard focus back on its own, so the modal
  // has to hand it to the app it was opened from — never to its own dying guest.
  describe("focus handoff on close", () => {
    let hostWebview: HTMLElement;

    beforeEach(() => {
      hostWebview = document.createElement("webview");
      document.body.appendChild(hostWebview);
    });

    afterEach(() => {
      hostWebview.remove();
    });

    it("should focus the live app behind the modal, not the modal's own webview", async () => {
      const hostFocus = jest.spyOn(hostWebview, "focus");
      const { store } = render(<LiveAppModal />);

      act(() => {
        store.dispatch(setLiveAppModal(baseParams));
      });
      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeVisible();
      });
      const modalWebview = screen.getByTestId("web3-app-webview");
      const modalWebviewFocus = jest.spyOn(modalWebview, "focus");

      act(() => {
        store.dispatch(setLiveAppModal(null));
      });

      await waitFor(() => {
        expect(hostFocus).toHaveBeenCalled();
      });
      expect(modalWebviewFocus).not.toHaveBeenCalled();
    });
  });

  describe("closing", () => {
    it("should close when setLiveAppModal(null) is dispatched", async () => {
      const { store } = render(<LiveAppModal />);

      act(() => {
        store.dispatch(setLiveAppModal(baseParams));
      });
      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeVisible();
      });

      act(() => {
        store.dispatch(setLiveAppModal(null));
      });

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("should clear Redux state when the close button is clicked", async () => {
      const { store, user } = render(<LiveAppModal />);

      act(() => {
        store.dispatch(setLiveAppModal(baseParams));
      });
      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeVisible();
      });

      await user.click(screen.getByRole("button", { name: /close/i }));

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(store.getState().liveAppModal).toBeNull();
    });
  });
});
