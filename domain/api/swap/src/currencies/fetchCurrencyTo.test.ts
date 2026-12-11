jest.mock("@ledgerhq/live-network", () => ({ __esModule: true, default: jest.fn() }));

import network from "@ledgerhq/live-network";
import { flattenV5CurrenciesToAndFrom } from "../utils/flattenV5Currencies";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import { fetchCurrencyTo } from "./fetchCurrencyTo";
import { fetchCurrencyToMock } from "./fetchCurrencyTo.mock";

const mockNetwork = jest.mocked(network);
const baseUrl = "https://swap.ledger.com/v5";
const providers = ["changelly", "cic", "moonpay", "oneinch", "paraswap"];

describe("fetchCurrencyTo", () => {
  beforeEach(() => {
    mockNetwork.mockReset();
  });

  it("success with 200", async () => {
    mockNetwork.mockResolvedValueOnce({ data: fetchCurrencyToMock } as never);

    const result = await fetchCurrencyTo(
      { baseUrl },
      {
        currencyFromId: "bitcoin",
        providers,
      },
    );

    expect(result).toStrictEqual(flattenV5CurrenciesToAndFrom(fetchCurrencyToMock));
    expect(mockNetwork).toHaveBeenCalledWith({
      method: "GET",
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      url: "https://swap.ledger.com/v5/currencies/to?providers-whitelist=changelly%2Ccic%2Cmoonpay%2Coneinch%2Cparaswap&additional-coins-flag=false&currency-from=bitcoin",
    });
    expect(mockNetwork.mock.calls[0][0]).not.toHaveProperty("headers");
  });

  it("fails with 400", async () => {
    const apiError = Object.assign(new Error("bad request"), { name: "LedgerAPI4xx" });
    mockNetwork.mockRejectedValueOnce(apiError);

    await expect(
      fetchCurrencyTo(
        { baseUrl },
        {
          currencyFromId: "bitcoin",
          providers,
        },
      ),
    ).rejects.toBe(apiError);
  });

  it("sends the additional coins flag and the X-Forwarded-For header when the user IP is set", async () => {
    mockNetwork.mockResolvedValueOnce({ data: fetchCurrencyToMock } as never);

    await fetchCurrencyTo(
      { baseUrl, userIP: "1.2.3.4" },
      { currencyFromId: "ethereum", providers: ["oneinch"], additionalCoinsFlag: true },
    );

    expect(mockNetwork).toHaveBeenCalledWith({
      method: "GET",
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      url: "https://swap.ledger.com/v5/currencies/to?providers-whitelist=oneinch&additional-coins-flag=true&currency-from=ethereum",
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
  });

  it("returns the mock data without a network call when useMocks is set", async () => {
    const result = await fetchCurrencyTo(
      { baseUrl, useMocks: true },
      { currencyFromId: "bitcoin", providers },
    );

    expect(result).toStrictEqual(flattenV5CurrenciesToAndFrom(fetchCurrencyToMock));
    expect(mockNetwork).not.toHaveBeenCalled();
  });
});
