import React from "react";
import { render, screen } from "@tests/test-renderer";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { NoAccountScreen } from "./NoAccountScreen";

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

describe("NoAccountScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("opens the account drawer on the Solana currency on mount", () => {
    render(<NoAccountScreen manifest={solanaManifest} setCurrentAccountHistDb={jest.fn()} />);

    expect(mockOpenDrawer).toHaveBeenCalledTimes(1);
    expect(mockOpenDrawer).toHaveBeenCalledWith(
      expect.objectContaining({ currencies: ["solana"], areCurrenciesFiltered: true }),
    );
  });

  it("opens the account drawer again when pressing the select button", async () => {
    const { user } = render(
      <NoAccountScreen manifest={solanaManifest} setCurrentAccountHistDb={jest.fn()} />,
    );

    await user.press(screen.getByText("Select Account"));

    expect(mockOpenDrawer).toHaveBeenCalledTimes(2);
  });
});
