import React from "react";
import { render } from "@testing-library/react-native";
import { AssetDetailAbout } from "@features/flow-asset-detail-about";
import { AssetDetailNews } from "@features/flow-asset-detail-news";
import { AssetInfoSectionsView } from "../AssetInfoSectionsView";

jest.mock("@features/flow-asset-detail-about", () => ({ AssetDetailAbout: jest.fn(() => null) }));
jest.mock("@features/flow-asset-detail-news", () => ({ AssetDetailNews: jest.fn(() => null) }));

describe("AssetInfoSectionsView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("gives the news the market id and the ledger id of the asset", () => {
    render(<AssetInfoSectionsView marketId="bitcoin" ledgerId="bitcoin" />);

    expect(jest.mocked(AssetDetailNews).mock.calls[0][0]).toEqual({
      marketId: "bitcoin",
      currencyId: "bitcoin",
    });
  });

  it("gives the about the ledger id of the asset", () => {
    render(<AssetInfoSectionsView marketId="solana" ledgerId="solana" />);

    expect(jest.mocked(AssetDetailAbout).mock.calls[0][0]).toEqual({ ledgerId: "solana" });
  });
});
