import type { CryptoAssetToken } from "../types";
import { toDetails, toLabel } from "./details";

const BARE_TOKEN: CryptoAssetToken = {
  id: "ethereum/erc20/usd__coin",
  name: "USD Coin",
  ticker: "USDC",
  delisted: false,
};

describe("details", () => {
  it("labels an output field in words", () => {
    expect(toLabel("contract_address")).toBe("Contract Address");
    expect(toLabel("id")).toBe("Id");
  });

  it("lists only the id and delisted state of a bare token", () => {
    expect(toDetails(BARE_TOKEN)).toEqual([
      { label: "ID", value: "ethereum/erc20/usd__coin" },
      { label: "Delisted", value: "No" },
    ]);
  });

  it("lists every field a token has, with each unit on its own line", () => {
    const details = toDetails({
      ...BARE_TOKEN,
      delisted: true,
      contractAddress: "0xa0b8",
      tokenType: "erc20",
      parentCurrency: "Ethereum (ETH)",
      ledgerSignature: "3045",
      units: [
        { name: "USDC", code: "USDC", magnitude: 6 },
        { name: "uUSDC", code: "uUSDC", magnitude: 0 },
      ],
    });

    expect(details.map(detail => detail.label)).toEqual([
      "ID",
      "Contract address",
      "Token type",
      "Parent currency",
      "Ledger signature",
      "Units",
      "Delisted",
    ]);
    expect(details[5].value).toBe("USDC (USDC): magnitude 6\nuUSDC (uUSDC): magnitude 0");
    expect(details[6].value).toBe("Yes");
  });
});
