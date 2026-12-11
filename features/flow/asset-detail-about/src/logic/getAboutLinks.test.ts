import { mockMarketAssetAbout } from "@domain/entity-market-asset-about/schema.mock";
import { getAboutLinks } from "./getAboutLinks";

describe("getAboutLinks", () => {
  it("lists the website, X and white paper in this order", () => {
    expect(getAboutLinks(mockMarketAssetAbout()).map(link => link.id)).toEqual([
      "website",
      "twitter",
      "whitepaper",
    ]);
  });

  it("keeps only the links the asset provides", () => {
    expect(getAboutLinks({ website: mockMarketAssetAbout().website }).map(link => link.id)).toEqual(
      ["website"],
    );
  });

  it("returns no link for an asset with a description only", () => {
    expect(getAboutLinks({ description: mockMarketAssetAbout().description })).toEqual([]);
  });
});
