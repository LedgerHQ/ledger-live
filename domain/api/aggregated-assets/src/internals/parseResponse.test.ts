import { parseAssetsResponse } from "./parseResponse";

const rate = { currencyId: "bitcoin", rate: 4.2, type: "APY", fetchAt: "2026-07-31T00:00:00Z" };
const meta = { id: "btc", ticker: "BTC", name: "Bitcoin", assetsIds: { bitcoin: "bitcoin" } };

const validResponse = {
  cryptoAssets: { btc: meta },
  networks: { bitcoin: { id: "bitcoin", name: "Bitcoin" } },
  cryptoOrTokenCurrencies: {},
  interestRates: { bitcoin: rate },
  markets: { bitcoin: { price: 1 } },
  currenciesOrder: { key: "marketCap", order: "desc", metaCurrencyIds: ["btc"] },
};

let warn: jest.SpyInstance;

beforeEach(() => {
  warn = jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("parseAssetsResponse", () => {
  it("keeps every item of a valid response and reports nothing", () => {
    expect(parseAssetsResponse(validResponse)).toEqual(validResponse);
    expect(warn).not.toHaveBeenCalled();
  });

  it("drops only the invalid item of a collection", () => {
    const parsed = parseAssetsResponse({
      ...validResponse,
      cryptoAssets: { btc: meta, eth: { ...meta, id: "eth", assetsIds: { ethereum: "" } } },
    });

    expect(Object.keys(parsed.cryptoAssets)).toEqual(["btc"]);
    expect(warn).toHaveBeenCalledWith(expect.any(String), {
      cryptoAssets: 1,
      networks: 0,
      interestRates: 0,
      metaCurrencyIds: 0,
      cryptoOrTokenCurrencies: 0,
    });
  });

  it("empties a collection whose every item is invalid", () => {
    const parsed = parseAssetsResponse({
      ...validResponse,
      interestRates: { a: { ...rate, rate: "4.2" }, b: { ...rate, fetchAt: "yesterday" } },
    });

    expect(parsed.interestRates).toEqual({});
    expect(warn).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ interestRates: 2 }),
    );
  });

  it("ignores an unknown field rather than dropping the item", () => {
    const parsed = parseAssetsResponse({
      ...validResponse,
      networks: { bitcoin: { id: "bitcoin", name: "Bitcoin", newField: true } },
    });

    expect(parsed.networks).toEqual({ bitcoin: { id: "bitcoin", name: "Bitcoin" } });
    expect(warn).not.toHaveBeenCalled();
  });

  it("drops an order entry that is not a string and counts it", () => {
    const parsed = parseAssetsResponse({
      ...validResponse,
      currenciesOrder: { key: "marketCap", order: "desc", metaCurrencyIds: ["btc", 42, null] },
    });

    expect(parsed.currenciesOrder.metaCurrencyIds).toEqual(["btc"]);
    expect(warn).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ metaCurrencyIds: 2 }),
    );
  });

  it.each([null, undefined, "oops", 42, [validResponse]])(
    "returns empty collections for a %p body without throwing",
    body => {
      expect(parseAssetsResponse(body)).toEqual({
        cryptoAssets: {},
        networks: {},
        cryptoOrTokenCurrencies: {},
        interestRates: {},
        markets: {},
        currenciesOrder: { key: "", order: "", metaCurrencyIds: [] },
      });
    },
  );

  it.each([null, "oops", 42, [validResponse]])("reports a %p body as malformed", body => {
    parseAssetsResponse(body);

    expect(warn).toHaveBeenCalledWith(expect.any(String), ["body"]);
  });

  it("treats a collection that is not an object as empty and reports it", () => {
    const parsed = parseAssetsResponse({ ...validResponse, networks: ["bitcoin"] });

    expect(parsed.networks).toEqual({});
    expect(warn).toHaveBeenCalledWith(expect.any(String), ["networks"]);
  });

  it("empties an order whose ids are not an array and reports it", () => {
    const parsed = parseAssetsResponse({
      ...validResponse,
      currenciesOrder: { key: "marketCap", order: "desc", metaCurrencyIds: "btc" },
    });

    expect(parsed.currenciesOrder.metaCurrencyIds).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.any(String), ["currenciesOrder.metaCurrencyIds"]);
  });

  it("does not report a missing container", () => {
    const { networks: _networks, currenciesOrder: _order, ...partial } = validResponse;

    parseAssetsResponse(partial);

    expect(warn).not.toHaveBeenCalled();
  });
});
