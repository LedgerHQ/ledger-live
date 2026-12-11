import React from "react";
import { render, screen } from "tests/testSetup";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { NoAccountOverlay } from "./NoAccountOverlay";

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

describe("NoAccountOverlay", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("opens the account selection on the Solana currency on mount", () => {
    render(<NoAccountOverlay manifest={solanaManifest} setCurrentAccountHistDb={jest.fn()} />);

    expect(mockOpenAssetAndAccount).toHaveBeenCalledTimes(1);
    expect(mockOpenAssetAndAccount).toHaveBeenCalledWith(
      expect.objectContaining({ currencies: ["solana"], areCurrenciesFiltered: true }),
    );
  });

  it("opens the account selection again when pressing the select button", async () => {
    const { user } = render(
      <NoAccountOverlay manifest={solanaManifest} setCurrentAccountHistDb={jest.fn()} />,
    );

    await user.click(screen.getByRole("button"));

    expect(mockOpenAssetAndAccount).toHaveBeenCalledTimes(2);
  });
});
