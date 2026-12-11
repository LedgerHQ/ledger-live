import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { DappAccountGate } from "./DappAccountGate";

jest.mock("./NoAccountScreen", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  return {
    NoAccountScreen: ({ manifest }: { manifest: { id: string } }) => (
      <MockText>{`no-account-screen:${manifest.id}`}</MockText>
    ),
  };
});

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

    expect(screen.getByText("loader")).toBeOnTheScreen();
    expect(screen.queryByText("no-account-screen:solana-dapp")).not.toBeOnTheScreen();
  });

  it("shows the loader while the accounts are loading", () => {
    renderGate({ isLoadingAccounts: true, currentAccountHistDbLoaded: true });

    expect(screen.getByText("loader")).toBeOnTheScreen();
  });

  it("shows the account selection screen of a Solana manifest once loaded", () => {
    renderGate({ isLoadingAccounts: false, currentAccountHistDbLoaded: true });

    expect(screen.getByText("no-account-screen:solana-dapp")).toBeOnTheScreen();
    expect(screen.queryByText("loader")).not.toBeOnTheScreen();
  });
});
