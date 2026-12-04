import { swapProviderDisplay } from "./providers";

describe("swapProviderDisplay", () => {
  it("should name a known provider and point at its boxed icon", () => {
    expect(swapProviderDisplay("oneinch")).toEqual({
      label: "1inch",
      iconUrl: "https://cdn.live.ledger.com/icons/providers/boxed/oneinch.svg",
    });
  });

  it.each(["1inch", " OneInch ", "one inch"])("should recognise %j as 1inch", provider => {
    expect(swapProviderDisplay(provider).label).toBe("1inch");
  });

  it("should show ParaSwap with the Velora icon it was renamed to", () => {
    expect(swapProviderDisplay("paraswap").iconUrl).toBe(
      "https://cdn.live.ledger.com/icons/providers/boxed/velora.svg",
    );
  });

  it("should keep an unknown provider as the agent wrote it, without an icon", () => {
    expect(swapProviderDisplay(" newdex ")).toEqual({ label: "newdex" });
  });
});
