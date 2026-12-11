import { transformCurrencyDetails } from "./transform";

describe("transformCurrencyDetails", () => {
  it("maps the description and the links", () => {
    expect(
      transformCurrencyDetails({
        description: "Bitcoin is a currency.",
        links: {
          website: ["https://bitcoin.org"],
          whitepaper: "https://bitcoin.org/bitcoin.pdf",
          twitter: "bitcoin",
        },
      }),
    ).toEqual({
      description: "Bitcoin is a currency.",
      website: "https://bitcoin.org",
      twitter: "https://x.com/bitcoin",
      whitepaper: "https://bitcoin.org/bitcoin.pdf",
    });
  });

  it("trims the description", () => {
    expect(transformCurrencyDetails({ description: "  Text  " })).toEqual({ description: "Text" });
  });

  it("keeps only what is provided", () => {
    expect(transformCurrencyDetails({ links: { website: ["https://tether.to/"] } })).toEqual({
      website: "https://tether.to/",
    });
  });

  it("takes the first non-empty website", () => {
    expect(
      transformCurrencyDetails({ links: { website: ["", null, "https://example.org"] } })?.website,
    ).toBe("https://example.org");
  });

  it("drops an http website instead of upgrading it", () => {
    expect(
      transformCurrencyDetails({
        description: "Stacks.",
        links: { website: ["http://stacks.co/"], whitepaper: "https://stacks.co/whitepaper.pdf" },
      }),
    ).toEqual({ description: "Stacks.", whitepaper: "https://stacks.co/whitepaper.pdf" });
  });

  it("drops a website whose scheme is malformed", () => {
    expect(
      transformCurrencyDetails({
        description: "text",
        links: { website: ["https;//www.binance.com"] },
      }),
    ).toEqual({ description: "text" });
  });

  it("drops a link that is not an http url", () => {
    expect(
      transformCurrencyDetails({
        description: "text",
        links: { whitepaper: "javascript:alert(1)" },
      }),
    ).toEqual({ description: "text" });
  });

  it("returns null when the only link is http and there is no description", () => {
    expect(transformCurrencyDetails({ links: { website: ["http://litecoin.org"] } })).toBeNull();
  });

  it("returns null when there is nothing to show", () => {
    expect(transformCurrencyDetails({ description: "  ", links: { website: [] } })).toBeNull();
    expect(transformCurrencyDetails({})).toBeNull();
  });
});
