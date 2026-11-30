import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import type { CryptoAssetToken, CryptoAssetsListQuery, CryptoAssetsListToolProps } from "../types";
import CryptoAssetsList from "./CryptoAssetsList";

const USDC: CryptoAssetToken = {
  id: "ethereum/erc20/usd__coin",
  name: "USD Coin",
  ticker: "USDC",
  delisted: false,
  contractAddress: "0xa0b8",
};

const OLD: CryptoAssetToken = {
  id: "ethereum/erc20/old",
  name: "Old",
  ticker: "OLD",
  delisted: true,
};

const DEFAULT_QUERY: CryptoAssetsListQuery = {
  networkFamily: "ethereum",
  pageSize: "1000",
  limit: "",
  ref: "",
  output: ["id", "name"],
};

const renderTool = (overrides: Partial<CryptoAssetsListToolProps> = {}) => {
  const props = {
    query: DEFAULT_QUERY,
    setQuery: jest.fn(),
    resetQuery: jest.fn(),
    outputFields: ["id", "name"],
    tokens: [USDC, OLD],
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
    ).toBeVisible();
    expect(screen.queryByText("No token found.")).not.toBeInTheDocument();
  });

  it("picks another family and page size", async () => {
    const { setQuery } = renderTool();

    await userEvent.click(screen.getByRole("radio", { name: "Solana" }));
    await userEvent.click(screen.getByRole("radio", { name: "10" }));

    expect(setQuery).toHaveBeenCalledWith({ networkFamily: "solana" });
    expect(setQuery).toHaveBeenCalledWith({ pageSize: "10" });
  });

  it("types the limit and the ref", async () => {
    const { setQuery } = renderTool();

    await userEvent.type(screen.getByLabelText("Maximum of results"), "5");
    await userEvent.type(screen.getByLabelText("CAL reference"), "m");

    expect(setQuery).toHaveBeenCalledWith({ limit: "5" });
    expect(setQuery).toHaveBeenCalledWith({ ref: "m" });
  });

  it("drops an output field that is unchecked", async () => {
    const { setQuery } = renderTool();

    await userEvent.click(screen.getByRole("checkbox", { name: "Name" }));

    expect(setQuery).toHaveBeenCalledWith({ output: ["id"] });
  });

  it("selects none, then all, of the output fields", async () => {
    const { setQuery } = renderTool({ query: { ...DEFAULT_QUERY, output: ["id"] } });

    await userEvent.click(screen.getByRole("button", { name: "Select none" }));
    await userEvent.click(screen.getByRole("button", { name: "Select all" }));

    expect(setQuery).toHaveBeenCalledWith({ output: [] });
    expect(setQuery).toHaveBeenCalledWith({ output: ["id", "name"] });
  });

  it("resets the options", async () => {
    const { resetQuery } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(resetQuery).toHaveBeenCalled();
  });

  it("expands a token to its details", async () => {
    renderTool();

    await userEvent.click(screen.getByText("USD Coin"));

    expect(screen.getByText("0xa0b8")).toBeVisible();
  });

  it("copies the id of a token without expanding it", async () => {
    const { copyToClipboard } = renderTool();

    await userEvent.click(screen.getAllByRole("button", { name: "Copy id" })[0]);

    expect(copyToClipboard).toHaveBeenCalledWith("ethereum/erc20/usd__coin");
    expect(screen.queryByText("0xa0b8")).not.toBeInTheDocument();
  });

  it("flags a delisted token", () => {
    renderTool();

    expect(screen.getByText("Delisted")).toBeVisible();
  });

  it("loads the next page when there is one", async () => {
    const loadNext = jest.fn();
    renderTool({ loadNext });

    await userEvent.click(screen.getByRole("button", { name: "Load more" }));

    expect(loadNext).toHaveBeenCalled();
  });

  it("shows the error of a failed read", () => {
    renderTool({ tokens: [], error: "boom" });

    expect(screen.getByText("boom")).toBeVisible();
  });

  it("says when no token is found", () => {
    renderTool({ tokens: [] });

    expect(screen.getByText("No token found.")).toBeVisible();
  });

  it("asks for the first read", async () => {
    const { read } = renderTool({ hasRead: false, tokens: [] });

    await userEvent.click(screen.getByRole("button", { name: "Read tokens" }));

    expect(read).toHaveBeenCalled();
  });

  it("refreshes the read", async () => {
    const { read } = renderTool();

    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));

    expect(read).toHaveBeenCalled();
  });
});
