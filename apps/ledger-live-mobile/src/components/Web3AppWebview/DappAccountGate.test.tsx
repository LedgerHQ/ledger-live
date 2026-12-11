import React from "react";
import { Text } from "react-native";
import { act } from "@testing-library/react-native";
import { render, screen } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { DappAccountGate } from "./DappAccountGate";

const mockOpenDrawer = jest.fn();

jest.mock("LLM/features/ModularDrawer", () => ({
  useModularDrawerController: jest.fn(() => ({ openDrawer: mockOpenDrawer })),
}));

const solanaManifest: LiveAppManifest = {
  id: "solana-dapp",
  name: "Solana Dapp",
  private: false,
  url: "https://example.com",
  homepageUrl: "https://example.com",
  icon: "",
  platforms: ["ios", "android"],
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

const Loader = () => <Text>loader</Text>;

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

    expect(screen.getByText("loader")).toBeOnTheScreen();
    expect(screen.queryByText("Select Account")).not.toBeOnTheScreen();
    expect(mockOpenDrawer).not.toHaveBeenCalled();
  });

  it("keeps the account selection unavailable while the accounts are loading", () => {
    renderGate({ isLoadingAccounts: true, currentAccountHistDbLoaded: true });

    expect(screen.getByText("loader")).toBeOnTheScreen();
    expect(mockOpenDrawer).not.toHaveBeenCalled();
  });

  it("opens the Solana account selection once loaded", () => {
    renderGate({ isLoadingAccounts: false, currentAccountHistDbLoaded: true });

    expect(screen.queryByText("loader")).not.toBeOnTheScreen();
    expect(screen.getByText("Select Account")).toBeOnTheScreen();
    expect(mockOpenDrawer).toHaveBeenCalledWith(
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
      mockOpenDrawer.mock.calls[0][0].onAccountSelected(account, undefined);
    });

    const updater = setCurrentAccountHistDb.mock.calls[0][0];
    expect(updater({ currentAccountHist: {} })).toEqual({
      currentAccountHist: { "solana-dapp": account.id },
    });
  });
});
