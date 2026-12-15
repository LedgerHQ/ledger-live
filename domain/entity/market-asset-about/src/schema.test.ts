import { MarketAssetAboutSchema } from "./schema";
import { mockMarketAssetAbout } from "./schema.mock";

describe("MarketAssetAboutSchema", () => {
  it("accepts a mock", () => {
    expect(MarketAssetAboutSchema.safeParse(mockMarketAssetAbout()).success).toBe(true);
  });

  it("accepts partial information", () => {
    expect(MarketAssetAboutSchema.safeParse({ website: "https://bitcoin.org" }).success).toBe(true);
  });

  it("rejects an http link, which is not displayed until the data is fixed", () => {
    expect(MarketAssetAboutSchema.safeParse({ website: "http://www.bitcoin.org" }).success).toBe(
      false,
    );
  });

  it("rejects a link that is not an https url", () => {
    expect(MarketAssetAboutSchema.safeParse({ website: "javascript:alert(1)" }).success).toBe(
      false,
    );
  });

  it("rejects an empty description", () => {
    expect(MarketAssetAboutSchema.safeParse({ description: "" }).success).toBe(false);
  });
});
