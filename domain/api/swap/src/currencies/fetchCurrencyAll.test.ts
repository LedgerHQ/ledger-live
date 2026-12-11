jest.mock("@ledgerhq/live-network", () => ({ __esModule: true, default: jest.fn() }));

import network from "@ledgerhq/live-network";
import { flattenV5CurrenciesAll } from "../utils/flattenV5Currencies";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import { fetchCurrencyAll } from "./fetchCurrencyAll";
import { fetchCurrencyAllMock } from "./fetchCurrencyAll.mock";

const mockNetwork = jest.mocked(network);
const baseUrl = "https://swap.ledger.com/v5";
const providers = ["changelly", "cic", "moonpay", "oneinch", "paraswap"];

describe("fetchCurrencyAll", () => {
  beforeEach(() => {
    mockNetwork.mockReset();
  });

  it("success with 200", async () => {
    mockNetwork.mockResolvedValue({ data: fetchCurrencyAllMock } as never);

    const result = await fetchCurrencyAll({ baseUrl }, { providers });

    expect(result).toStrictEqual(flattenV5CurrenciesAll(fetchCurrencyAllMock));
    expect(mockNetwork).toHaveBeenCalledWith({
      method: "GET",
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      url: "https://swap.ledger.com/v5/currencies/all?providers-whitelist=changelly%2Ccic%2Cmoonpay%2Coneinch%2Cparaswap&additional-coins-flag=false",
    });
    expect(mockNetwork.mock.calls[0][0]).not.toHaveProperty("headers");
  });

  it("sends the additional coins flag and the X-Forwarded-For header when the user IP is set", async () => {
    mockNetwork.mockResolvedValue({ data: fetchCurrencyAllMock } as never);

    await fetchCurrencyAll(
      { baseUrl, userIP: "1.2.3.4" },
      { providers: ["oneinch"], additionalCoinsFlag: true },
    );

    expect(mockNetwork).toHaveBeenCalledWith({
      method: "GET",
      timeout: DEFAULT_SWAP_TIMEOUT_MS,
      url: "https://swap.ledger.com/v5/currencies/all?providers-whitelist=oneinch&additional-coins-flag=true",
      headers: { "X-Forwarded-For": "1.2.3.4" },
    });
  });

  it("returns the mock data without a network call when useMocks is set", async () => {
    const result = await fetchCurrencyAll({ baseUrl, useMocks: true }, { providers });

    expect(result).toStrictEqual(flattenV5CurrenciesAll(fetchCurrencyAllMock));
    expect(mockNetwork).not.toHaveBeenCalled();
  });

  it("throws the network error", async () => {
    const networkError = new Error("network error");
    mockNetwork.mockRejectedValue(networkError);

    await expect(fetchCurrencyAll({ baseUrl }, { providers })).rejects.toBe(networkError);
  });
});
