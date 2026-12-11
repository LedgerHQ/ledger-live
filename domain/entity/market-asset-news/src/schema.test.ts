import { MarketAssetNewsItemSchema, MarketAssetNewsSchema } from "./schema";
import { mockMarketAssetNews, mockMarketAssetNewsItem } from "./schema.mock";

describe("MarketAssetNewsItemSchema", () => {
  it("accepts a mock item", () => {
    expect(MarketAssetNewsItemSchema.safeParse(mockMarketAssetNewsItem()).success).toBe(true);
  });

  it("accepts an item without image", () => {
    const { imageUrl: _imageUrl, ...item } = mockMarketAssetNewsItem();

    expect(MarketAssetNewsItemSchema.safeParse(item).success).toBe(true);
  });

  it.each(["javascript:alert(1)", "http://www.theblock.co/"])(
    "rejects an item whose url is %s",
    url => {
      const item = { ...mockMarketAssetNewsItem(), url };

      expect(MarketAssetNewsItemSchema.safeParse(item).success).toBe(false);
    },
  );

  it("drops an image that is not https and keeps the item", () => {
    const item = { ...mockMarketAssetNewsItem(), imageUrl: "http://example.org/image.png" };

    const parsed = MarketAssetNewsItemSchema.parse(item);

    expect(parsed.title).toBe(item.title);
    expect(parsed.imageUrl).toBeUndefined();
  });

  it("rejects an item with an empty title", () => {
    const item = { ...mockMarketAssetNewsItem(), title: "" };

    expect(MarketAssetNewsItemSchema.safeParse(item).success).toBe(false);
  });
});

describe("MarketAssetNewsSchema", () => {
  it("accepts the mock list", () => {
    expect(MarketAssetNewsSchema.safeParse(mockMarketAssetNews()).success).toBe(true);
  });
});
