import { render, screen, userEvent } from "@support/jest/devtools/native";
import type { CryptoAssetToken, CryptoAssetsListToolProps } from "../types";
import CryptoAssetsList from "./CryptoAssetsList";

const USDC: CryptoAssetToken = {
  id: "ethereum/erc20/usd__coin",
  name: "USD Coin",
  ticker: "USDC",
  delisted: false,
  contractAddress: "0xa0b8",
};

const renderTool = (overrides: Partial<CryptoAssetsListToolProps> = {}) => {
  const props = {
    query: {
      networkFamily: "ethereum",
      pageSize: "1000",
      limit: "",
      ref: "",
      output: ["id", "name"],
    },
    setQuery: jest.fn(),
    resetQuery: jest.fn(),
    outputFields: ["id", "name"],
    tokens: [USDC],
    isLoading: false,
    hasRead: true,
    read: jest.fn(),
    copyToClipboard: jest.fn(),
    ...overrides,
  } satisfies CryptoAssetsListToolProps;
  render(<CryptoAssetsList {...props} />);
  return props;
};

describe("CryptoAssetsList", () => {
  it("waits for a read before saying there is no token", () => {
    renderTool({ hasRead: false, tokens: [] });

    expect(
      screen.getByText("Nothing read yet. Read the tokens to ask the Crypto Assets List."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("No token found.")).not.toBeOnTheScreen();
  });

  it("reads another family", async () => {
    const user = userEvent.setup();
    const { setQuery } = renderTool();

    await user.press(screen.getByText("Solana"));

    expect(setQuery).toHaveBeenCalledWith({ networkFamily: "solana" });
  });

  it("expands a token to its details", async () => {
    const user = userEvent.setup();
    renderTool();

    await user.press(screen.getByText("USD Coin"));

    expect(screen.getByText("0xa0b8")).toBeOnTheScreen();
  });

  it("copies the id of a token", async () => {
    const user = userEvent.setup();
    const { copyToClipboard } = renderTool();

    await user.press(screen.getByText("Copy id"));

    expect(copyToClipboard).toHaveBeenCalledWith("ethereum/erc20/usd__coin");
  });

  it("shows the error of a failed read", () => {
    renderTool({ tokens: [], error: "boom" });

    expect(screen.getByText("boom")).toBeOnTheScreen();
  });

  it("asks for the first read", async () => {
    const user = userEvent.setup();
    const { read } = renderTool({ hasRead: false, tokens: [] });

    await user.press(screen.getByText("Read tokens"));

    expect(read).toHaveBeenCalledTimes(1);
  });
});
