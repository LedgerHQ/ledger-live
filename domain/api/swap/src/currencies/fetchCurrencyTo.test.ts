import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { fetchCurrencyTo } from "./fetchCurrencyTo";

const baseUrl = "https://swap.test/v5";
const providers = ["changelly", "cic", "moonpay", "oneinch", "paraswap"];

const server = setupServer();
const httpResponse = {
  currencyGroups: [
    { network: "bitcoin", supportedCurrencies: ["to-btc", "to-eth"] },
    { network: "solana", supportedCurrencies: ["to-eth", "to-sol"] },
  ],
};

const endpoints = { currenciesTo: jest.fn<Response, [{ request: Request }]>() };

function requestAt(callIndex: number): Request {
  return endpoints.currenciesTo.mock.calls[callIndex][0].request;
}

describe("fetchCurrencyTo", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeEach(() => {
    endpoints.currenciesTo.mockReset().mockImplementation(() => HttpResponse.json(httpResponse));
    server.use(http.get(`${baseUrl}/currencies/to`, endpoints.currenciesTo));
  });

  it("should return the unique currency ids when the server answers 200", async () => {
    const result = await fetchCurrencyTo({ baseUrl }, { currencyFromId: "bitcoin", providers });

    expect(result).toStrictEqual(["to-btc", "to-eth", "to-sol"]);
    expect(endpoints.currenciesTo).toHaveBeenCalledTimes(1);
    const url = new URL(requestAt(0).url);
    expect(url.pathname).toBe("/v5/currencies/to");
    expect(url.searchParams.get("providers-whitelist")).toBe(
      "changelly,cic,moonpay,oneinch,paraswap",
    );
    expect(url.searchParams.get("additional-coins-flag")).toBe("false");
    expect(url.searchParams.get("currency-from")).toBe("bitcoin");
    expect(requestAt(0).headers.has("X-Forwarded-For")).toBe(false);
  });

  it("should reject with the API error when the server answers an HTTP error", async () => {
    endpoints.currenciesTo.mockImplementation(() =>
      HttpResponse.json({ message: "bad request" }, { status: 422 }),
    );

    await expect(
      fetchCurrencyTo({ baseUrl }, { currencyFromId: "bitcoin", providers }),
    ).rejects.toMatchObject({ name: "LedgerAPI4xx", message: "bad request" });
  });

  it("should send the additional coins flag and the X-Forwarded-For header when the user IP is set", async () => {
    await fetchCurrencyTo(
      { baseUrl, userIP: "1.2.3.4" },
      { currencyFromId: "ethereum", providers: ["oneinch"], additionalCoinsFlag: true },
    );

    const url = new URL(requestAt(0).url);
    expect(url.searchParams.get("providers-whitelist")).toBe("oneinch");
    expect(url.searchParams.get("additional-coins-flag")).toBe("true");
    expect(url.searchParams.get("currency-from")).toBe("ethereum");
    expect(requestAt(0).headers.get("X-Forwarded-For")).toBe("1.2.3.4");
  });

  it("should return the mock data without a request when useMocks is set", async () => {
    const result = await fetchCurrencyTo(
      { baseUrl, useMocks: true },
      { currencyFromId: "bitcoin", providers },
    );

    expect(result.length).toBeGreaterThan(0);
    expect(result).not.toContain("to-btc");
    expect(endpoints.currenciesTo).not.toHaveBeenCalled();
  });
});
