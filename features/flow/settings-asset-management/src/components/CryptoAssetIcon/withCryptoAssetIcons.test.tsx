import { isValidElement } from "react";
import type { AssetManagementRowViewProps } from "../../AssetManagement.types";
import { CryptoAssetIcon } from "./CryptoAssetIcon";
import { withCryptoAssetIcons } from "./withCryptoAssetIcons";

const cryptoAssetsRow: AssetManagementRowViewProps = {
  id: "cryptoAssets",
  title: "Crypto assets",
  trailing: {
    type: "select",
    value: "bitcoin",
    options: [
      { value: "bitcoin", label: "Bitcoin", description: "BTC" },
      { value: "ethereum", label: "Ethereum", description: "ETH" },
    ],
    onSelectOption: jest.fn(),
  },
};

describe("withCryptoAssetIcons", () => {
  it("puts the icon of each crypto asset before its option", () => {
    const row = withCryptoAssetIcons(cryptoAssetsRow);

    const options = row.trailing?.type === "select" ? row.trailing.options : [];
    expect(
      options.map(
        ({ leading }) => isValidElement(leading) && { type: leading.type, props: leading.props },
      ),
    ).toEqual([
      { type: CryptoAssetIcon, props: { id: "bitcoin", ticker: "BTC" } },
      { type: CryptoAssetIcon, props: { id: "ethereum", ticker: "ETH" } },
    ]);
  });

  it("leaves the other rows as they are", () => {
    const row: AssetManagementRowViewProps = {
      id: "hiddenTokens",
      title: "Hidden tokens",
      trailing: { type: "chevron", onSelect: jest.fn() },
    };

    expect(withCryptoAssetIcons(row)).toBe(row);
  });
});
