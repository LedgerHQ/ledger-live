import React from "react";
import { act, render, screen } from "tests/testSetup";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { DappAccountGate } from "./DappAccountGate";
import type { WebviewLoader } from "./types";

const mockOpenAssetAndAccount = jest.fn();

jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetAndAccount", () => ({
  useOpenAssetAndAccount: () => ({ openAssetAndAccount: mockOpenAssetAndAccount }),
}));

const solanaManifest: LiveAppManifest = {
  id: "solana-dapp",
  name: "Solana Dapp",
  private: false,
  url: "https://example.com",
  homepageUrl: "https://example.com",
  icon: "",
  platforms: ["desktop"],
  providerTestBaseUrl: "",
  providerTestId: "",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  categories: [],
  currencies: "*",
  content: { shortDescription: { en: "Test" }, description: { en: "Test" } },
  permissions: [],
  domains: ["https://example.com"],
  visibility: "complete",
  dapp: {
    provider: "solana",
    nanoApp: "Solana",
    networks: [{ currency: "solana", cluster: "mainnet-beta" }],
  },
};

const Loader: WebviewLoader = ({ manifest, isLoading }) => (
  <div>{`loader:${manifest.id}:${isLoading}`}</div>
);

function renderGate(
  props: { isLoadingAccounts: boolean; currentAccountHistDbLoaded?: boolean },
  setCurrentAccountHistDb = jest.fn(),
) {
  return render(
    <DappAccountGate
      manifest={solanaManifest}
      setCurrentAccountHistDb={setCurrentAccountHistDb}
      Loader={Loader}
      {...props}
    />,
  );
}

describe("DappAccountGate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("keeps the account selection unavailable while the account history is not loaded", () => {
    renderGate({ isLoadingAccounts: false, currentAccountHistDbLoaded: false });

    expect(screen.getByText("loader:solana-dapp:true")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
    expect(mockOpenAssetAndAccount).not.toHaveBeenCalled();
  });

  it("keeps the account selection unavailable while the accounts are loading", () => {
    renderGate({ isLoadingAccounts: true, currentAccountHistDbLoaded: true });

    expect(screen.getByText("loader:solana-dapp:true")).toBeVisible();
    expect(mockOpenAssetAndAccount).not.toHaveBeenCalled();
  });

  it("opens the Solana account selection once loaded", () => {
    renderGate({ isLoadingAccounts: false, currentAccountHistDbLoaded: true });

    expect(screen.queryByText("loader:solana-dapp:true")).toBeNull();
    expect(screen.getByRole("button")).toBeVisible();
    expect(mockOpenAssetAndAccount).toHaveBeenCalledWith(
      expect.objectContaining({ currencies: ["solana"], areCurrenciesFiltered: true }),
    );
  });

  it("persists the chosen Solana account through the forwarded history setter", () => {
    const setCurrentAccountHistDb = jest.fn();
    const account = genAccount("solana-gate", { currency: getCryptoCurrencyById("solana") });
    renderGate(
      { isLoadingAccounts: false, currentAccountHistDbLoaded: true },
      setCurrentAccountHistDb,
    );

    act(() => {
      mockOpenAssetAndAccount.mock.calls[0][0].onSuccess(account);
    });

    const updater = setCurrentAccountHistDb.mock.calls[0][0];
    expect(updater({ currentAccountHist: {} })).toEqual({
      currentAccountHist: { "solana-dapp": account.id },
    });
  });
});
