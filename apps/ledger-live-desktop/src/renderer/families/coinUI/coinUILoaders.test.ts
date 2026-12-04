import { coinUILoaders } from "./coinUILoaders";

describe("coinUILoaders", () => {
  it("loads the Tron coin UI lazily", async () => {
    const coinUI = await coinUILoaders.tron();

    expect(coinUI.accountActions?.useAccountActions).toBeDefined();
    expect(coinUI.accountDetail?.Delegations).toBeDefined();
  });

  it("has no loader for a family that has not moved", () => {
    expect(coinUILoaders).not.toHaveProperty("bitcoin");
  });
});
