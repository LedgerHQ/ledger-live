import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { fetchCurrencyAll } from "./fetchCurrencyAll";
import { fetchCurrencyAllMock } from "./fetchCurrencyAll.mock";

const baseUrl = "https://swap.test/v5";
const providers = ["changelly", "cic", "moonpay", "oneinch", "paraswap"];

const server = setupServer();
const httpResponse = {
  from: [{ network: "bitcoin", supportedCurrencies: ["btc", "eth"] }],
  to: [{ network: "solana", supportedCurrencies: ["eth", "sol"] }],
};
const mockCurrencyIds = new Set(
  [...fetchCurrencyAllMock.from, ...fetchCurrencyAllMock.to].flatMap(
    group => group.supportedCurrencies,
  ),
);

const endpoints = { currenciesAll: jest.fn<Response, [{ request: Request }]>() };

function requestAt(callIndex: number): Request {
  return endpoints.currenciesAll.mock.calls[callIndex][0].request;
}

describe("fetchCurrencyAll", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeEach(() => {
    endpoints.currenciesAll.mockReset().mockImplementation(() => HttpResponse.json(httpResponse));
    server.use(http.get(`${baseUrl}/currencies/all`, endpoints.currenciesAll));
  });

  it("should return the unique currency ids when the server answers 200", async () => {
    const result = await fetchCurrencyAll({ baseUrl }, { providers });

    expect(result).toStrictEqual(["btc", "eth", "sol"]);
    expect(endpoints.currenciesAll).toHaveBeenCalledTimes(1);
    const url = new URL(requestAt(0).url);
    expect(url.pathname).toBe("/v5/currencies/all");
    expect(url.searchParams.get("providers-whitelist")).toBe(
      "changelly,cic,moonpay,oneinch,paraswap",
    );
    expect(url.searchParams.get("additional-coins-flag")).toBe("false");
    expect(requestAt(0).headers.has("X-Forwarded-For")).toBe(false);
  });

  it("should send the additional coins flag and the X-Forwarded-For header when the user IP is set", async () => {
    await fetchCurrencyAll(
      { baseUrl, userIP: "1.2.3.4" },
      { providers: ["oneinch"], additionalCoinsFlag: true },
    );

    const url = new URL(requestAt(0).url);
    expect(url.searchParams.get("providers-whitelist")).toBe("oneinch");
    expect(url.searchParams.get("additional-coins-flag")).toBe("true");
    expect(requestAt(0).headers.get("X-Forwarded-For")).toBe("1.2.3.4");
  });

  it("should return the mock data without a request when useMocks is set", async () => {
    const result = await fetchCurrencyAll({ baseUrl, useMocks: true }, { providers });

    expect(result).toStrictEqual([...mockCurrencyIds]);
    expect(endpoints.currenciesAll).not.toHaveBeenCalled();
  });

  it("should reject with the API error when the server answers an HTTP error", async () => {
    endpoints.currenciesAll.mockImplementation(() =>
      HttpResponse.json({ message: "bad request" }, { status: 422 }),
    );

    await expect(fetchCurrencyAll({ baseUrl }, { providers })).rejects.toMatchObject({
      name: "LedgerAPI4xx",
      message: "bad request",
    });
  });
});
