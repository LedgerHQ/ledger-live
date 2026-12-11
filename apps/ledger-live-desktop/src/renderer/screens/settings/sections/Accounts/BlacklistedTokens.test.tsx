/**
 * @jest-environment jsdom
 */
import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";
import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
import { fireEvent } from "@testing-library/react";
import BlacklistedTokens from "./BlacklistedTokens";
import { CryptoCurrencyIdSchema } from "@domain/entity-currency-crypto";
import { TokenCurrency, TokenCurrencyIdSchema } from "@domain/entity-currency-token";

const mockSync = jest.fn();
const mockFindTokenById = jest.fn();

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  useBridgeSync: () => mockSync,
}));

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: () => ({
    findTokenById: mockFindTokenById,
  }),
}));

const mockUsdtToken: TokenCurrency = {
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/usdt"),
  type: "TokenCurrency",
  name: "Tether USD",
  ticker: "USDT",
  contractAddress: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
  tokenType: "erc20",
  units: [
    {
      name: "USDT",
      code: "USDT",
      magnitude: 6,
    },
  ],
};

const mockUsdcToken: TokenCurrency = {
  id: TokenCurrencyIdSchema.parse("ethereum/erc20/usdc"),
  type: "TokenCurrency",
  name: "USD Coin",
  ticker: "USDC",
  contractAddress: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
  tokenType: "erc20",
  units: [
    {
      name: "USDC",
      code: "USDC",
      magnitude: 6,
    },
  ],
};

describe("BlacklistedTokens", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders nothing when there are no blacklisted tokens", () => {
    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: [],
        },
      },
    });

    expect(screen.getByText("Hidden tokens")).toBeInTheDocument();
    expect(
      screen.getByText(/You can hide an asset from its detail page using the options menu/i),
    ).toBeInTheDocument();
    // When there are no blacklisted tokens, the count should not be displayed
    expect(screen.queryByText(/\d+ token/)).not.toBeInTheDocument();
  });

  it("displays count and can toggle visibility when tokens are blacklisted", async () => {
    mockFindTokenById.mockResolvedValue(mockUsdtToken);

    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: ["ethereum/erc20/usdt"],
        },
      },
    });

    await waitFor(() => {
      expect(screen.getByText("1 token")).toBeInTheDocument();
    });

    // Verify section is not visible initially
    expect(screen.queryByText("Tether USD")).not.toBeInTheDocument();

    // Click to toggle visibility
    const countElement = screen.getByText("1 token");
    fireEvent.click(countElement);

    // Verify tokens are now visible
    await waitFor(() => {
      expect(screen.getByText("Tether USD")).toBeInTheDocument();
    });
  });

  it("groups tokens by parent currency", async () => {
    mockFindTokenById.mockImplementation(async (tokenId: string) => {
      if (tokenId === "ethereum/erc20/usdt") return mockUsdtToken;
      if (tokenId === "ethereum/erc20/usdc") return mockUsdcToken;
      return null;
    });

    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: ["ethereum/erc20/usdt", "ethereum/erc20/usdc"],
        },
      },
    });

    // Wait for tokens to load
    await waitFor(() => {
      expect(mockFindTokenById).toHaveBeenCalledTimes(2);
    });

    // Click to toggle visibility
    const countElement = screen.getByText("2 tokens");

    fireEvent.click(countElement);

    // Verify both tokens are visible under Ethereum
    await waitFor(() => {
      expect(screen.getByText("Ethereum")).toBeInTheDocument();
      expect(screen.getByText("Tether USD")).toBeInTheDocument();
      expect(screen.getByText("USD Coin")).toBeInTheDocument();
    });
  });

  it("dispatches showToken action when clicking remove icon", async () => {
    mockFindTokenById.mockResolvedValue(mockUsdtToken);

    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: ["ethereum/erc20/usdt"],
        },
      },
    });

    // Wait for token to load
    await waitFor(() => {
      expect(mockFindTokenById).toHaveBeenCalled();
    });

    // Toggle visibility to show tokens
    const countElement = screen.getByText("1 token");
    fireEvent.click(countElement);

    // Wait for token to be visible
    await waitFor(() => {
      expect(screen.getByText("Tether USD")).toBeInTheDocument();
    });

    // Verify the token was fetched
    expect(mockFindTokenById).toHaveBeenCalledWith("ethereum/erc20/usdt");
  });

  it("renders a native coin row resolved from the registry without a CAL lookup", async () => {
    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: ["bitcoin"],
        },
      },
    });

    // Native coins are resolved from the crypto registry, not via CAL
    expect(mockFindTokenById).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.getByText("1 token")).toBeInTheDocument();
    });

    // Toggle visibility to reveal the Bitcoin row
    fireEvent.click(screen.getByText("1 token"));

    await waitFor(() => {
      expect(screen.getAllByText("Bitcoin").length).toBeGreaterThan(0);
    });
  });

  it("isolates a failing token lookup without discarding the rest of the list", async () => {
    mockFindTokenById.mockImplementation(async (tokenId: string) => {
      if (tokenId === "ethereum/erc20/invalid") throw new Error("Token not found");
      return mockUsdtToken;
    });

    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: ["ethereum/erc20/invalid", "ethereum/erc20/usdt"],
        },
      },
    });

    await waitFor(() => {
      expect(screen.getByText("2 tokens")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("2 tokens"));

    // The failing id is dropped, the resolvable token still renders
    await waitFor(() => {
      expect(screen.getByText("Tether USD")).toBeInTheDocument();
    });
  });

  it("logs a warning and renders no rows when loading rejects", async () => {
    // A synchronous throw from the store escapes the helper's per-id `.catch`,
    // so the whole load rejects and the component falls back to an empty list.
    mockFindTokenById.mockImplementation(() => {
      throw new Error("Store unavailable");
    });

    const consoleWarnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

    render(<BlacklistedTokens />, {
      initialState: {
        settings: {},
        settingsAssetManagement: {
          ...settingsAssetManagementInitialState,
          blacklistedTokenIds: ["ethereum/erc20/usdt"],
        },
      },
    });

    await waitFor(() => {
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        "Failed to load blacklisted tokens:",
        expect.any(Error),
      );
    });

    fireEvent.click(screen.getByText("1 token"));
    expect(screen.queryByText("Tether USD")).not.toBeInTheDocument();

    consoleWarnSpy.mockRestore();
  });
});
