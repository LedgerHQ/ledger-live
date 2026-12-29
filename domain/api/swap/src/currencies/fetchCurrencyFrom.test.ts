import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { fetchCurrencyFrom } from "./fetchCurrencyFrom";

const baseUrl = "https://swap.test/v5";
const providers = ["changelly", "cic", "moonpay", "oneinch", "paraswap"];

const server = setupServer();
const httpResponse = {
  currencyGroups: [
    { network: "bitcoin", supportedCurrencies: ["from-btc", "from-eth"] },
    { network: "solana", supportedCurrencies: ["from-eth", "from-sol"] },
  ],
};

const endpoints = { currenciesFrom: jest.fn<Response, [{ request: Request }]>() };

function requestAt(callIndex: number): Request {
  return endpoints.currenciesFrom.mock.calls[callIndex][0].request;
}

describe("fetchCurrencyFrom", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeEach(() => {
    endpoints.currenciesFrom.mockReset().mockImplementation(() => HttpResponse.json(httpResponse));
    server.use(http.get(`${baseUrl}/currencies/from`, endpoints.currenciesFrom));
  });

  it("should return the unique currency ids when the server answers 200", async () => {
    const result = await fetchCurrencyFrom({ baseUrl }, { currencyTo: "bitcoin", providers });

    expect(result).toStrictEqual(["from-btc", "from-eth", "from-sol"]);
    expect(endpoints.currenciesFrom).toHaveBeenCalledTimes(1);
    const url = new URL(requestAt(0).url);
    expect(url.pathname).toBe("/v5/currencies/from");
    expect(url.searchParams.get("providers-whitelist")).toBe(
      "changelly,cic,moonpay,oneinch,paraswap",
    );
    expect(url.searchParams.get("additional-coins-flag")).toBe("false");
    expect(url.searchParams.get("currency-to")).toBe("bitcoin");
    expect(requestAt(0).headers.has("X-Forwarded-For")).toBe(false);
  });

  it("should omit currency-to and send the X-Forwarded-For header when the user IP is set", async () => {
    await fetchCurrencyFrom(
      { baseUrl, userIP: "1.2.3.4" },
      { providers: ["oneinch"], additionalCoinsFlag: true },
    );

    const url = new URL(requestAt(0).url);
    expect(url.searchParams.get("providers-whitelist")).toBe("oneinch");
    expect(url.searchParams.get("additional-coins-flag")).toBe("true");
    expect(url.searchParams.has("currency-to")).toBe(false);
    expect(requestAt(0).headers.get("X-Forwarded-For")).toBe("1.2.3.4");
  });

  it("should return the mock data without a request when useMocks is set", async () => {
    const result = await fetchCurrencyFrom({ baseUrl, useMocks: true }, { providers });

    expect(result.length).toBeGreaterThan(0);
    expect(result).not.toContain("from-btc");
    expect(endpoints.currenciesFrom).not.toHaveBeenCalled();
  });

  it("should throw its own error with the API error as cause when the server answers an HTTP error", async () => {
    endpoints.currenciesFrom.mockImplementation(() =>
      HttpResponse.json({ message: "bad request" }, { status: 422 }),
    );

    const error = await fetchCurrencyFrom({ baseUrl }, { providers }).catch(
      (rejection: unknown) => rejection,
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      message: "Something went wrong in fetchCurrencyFrom call",
      cause: { name: "LedgerAPI4xx", message: "bad request" },
    });
  });
});
