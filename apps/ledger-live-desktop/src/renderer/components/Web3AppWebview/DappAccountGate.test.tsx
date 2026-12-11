import React from "react";
import { render, screen } from "tests/testSetup";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { DappAccountGate } from "./DappAccountGate";
import type { WebviewLoader } from "./types";

jest.mock("./NoAccountOverlay", () => ({
  NoAccountOverlay: ({ manifest }: { manifest: { id: string } }) => (
    <div>{`no-account-overlay:${manifest.id}`}</div>
  ),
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

function renderGate(props: { isLoadingAccounts: boolean; currentAccountHistDbLoaded?: boolean }) {
  return render(
    <DappAccountGate
      manifest={solanaManifest}
      setCurrentAccountHistDb={jest.fn()}
      Loader={Loader}
      {...props}
    />,
  );
}

describe("DappAccountGate", () => {
  it("shows the loader while the account history is not loaded", () => {
    renderGate({ isLoadingAccounts: false, currentAccountHistDbLoaded: false });

    expect(screen.getByText("loader:solana-dapp:true")).toBeVisible();
    expect(screen.queryByText("no-account-overlay:solana-dapp")).toBeNull();
  });

  it("shows the loader while the accounts are loading", () => {
    renderGate({ isLoadingAccounts: true, currentAccountHistDbLoaded: true });

    expect(screen.getByText("loader:solana-dapp:true")).toBeVisible();
  });

  it("shows the account selection overlay of a Solana manifest once loaded", () => {
    renderGate({ isLoadingAccounts: false, currentAccountHistDbLoaded: true });

    expect(screen.getByText("no-account-overlay:solana-dapp")).toBeVisible();
    expect(screen.queryByText("loader:solana-dapp:true")).toBeNull();
  });
});
