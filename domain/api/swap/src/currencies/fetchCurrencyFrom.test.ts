jest.mock("@ledgerhq/live-network", () => ({ __esModule: true, default: jest.fn() }));

import network from "@ledgerhq/live-network";
import { flattenV5CurrenciesToAndFrom } from "../utils/flattenV5Currencies";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import { fetchCurrencyFrom } from "./fetchCurrencyFrom";
import { fetchCurrencyFromMock } from "./fetchCurrencyFrom.mock";

const mockNetwork = jest.mocked(network);
const baseUrl = "https://swap.ledger.com/v5";
const providers = ["changelly", "cic", "moonpay", "oneinch", "paraswap"];

describe("fetchCurrencyFrom", () => {
  beforeEach(() => {
    mockNetwork.mockReset();
  });

  it("success with 200", async () => {
    mockNetwork.mockResolvedValue({ data: fetchCurrencyFromMock } as never);

    const result = await fetchCurrencyFrom(
      { baseUrl },
      {
        currencyTo: "bitcoin",
        providers,
      },
    );

    expect(result).toStrictEqual(flattenV5CurrenciesToAndFrom(fetchCurrencyFromMock));
    expect(mockNetwork).toHaveBeenCalledWith({
      method: "GET",
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      url: "https://swap.ledger.com/v5/currencies/from?providers-whitelist=changelly%2Ccic%2Cmoonpay%2Coneinch%2Cparaswap&additional-coins-flag=false&currency-to=bitcoin",
    });
    expect(mockNetwork.mock.calls[0][0]).not.toHaveProperty("headers");
  });

  it("omits currency-to and sends the X-Forwarded-For header when the user IP is set", async () => {
    mockNetwork.mockResolvedValue({ data: fetchCurrencyFromMock } as never);

    await fetchCurrencyFrom(
      { baseUrl, userIP: "1.2.3.4" },
      { providers: ["oneinch"], additionalCoinsFlag: true },
    );

    expect(mockNetwork).toHaveBeenCalledWith({
      method: "GET",
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      url: "https://swap.ledger.com/v5/currencies/from?providers-whitelist=oneinch&additional-coins-flag=true",
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
  });

  it("returns the mock data without a network call when useMocks is set", async () => {
    const result = await fetchCurrencyFrom({ baseUrl, useMocks: true }, { providers });

    expect(result).toStrictEqual(flattenV5CurrenciesToAndFrom(fetchCurrencyFromMock));
    expect(mockNetwork).not.toHaveBeenCalled();
  });

  it("throws its own error when the network call fails", async () => {
    mockNetwork.mockRejectedValue(new Error("network error"));

    await expect(fetchCurrencyFrom({ baseUrl }, { providers })).rejects.toThrow(
      "Something went wrong in fetchCurrencyFrom call",
    );
  });
});
