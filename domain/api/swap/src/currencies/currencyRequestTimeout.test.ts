import network from "@ledgerhq/live-network";
import { DEFAULT_SWAP_TIMEOUT_MS } from "../utils/timeout";
import { fetchCurrencyAll } from "./fetchCurrencyAll";
import { fetchCurrencyFrom } from "./fetchCurrencyFrom";
import { fetchCurrencyTo } from "./fetchCurrencyTo";

jest.mock("@ledgerhq/live-network");

const networkMock = jest.mocked(network);
const context = { baseUrl: "https://swap.test/v5" };
const providers = ["oneinch"];

describe("currency requests transport", () => {
  beforeEach(() => {
    networkMock.mockReset();
    networkMock.mockResolvedValue({ data: { from: [], to: [], currencyGroups: [] } } as never);
  });

  it("should use a 10 second timeout", () => {
    expect(DEFAULT_SWAP_TIMEOUT_MS).toBe(10000);
  });

  it.each([
    ["fetchCurrencyAll", () => fetchCurrencyAll(context, { providers })],
    ["fetchCurrencyFrom", () => fetchCurrencyFrom(context, { providers })],
    ["fetchCurrencyTo", () => fetchCurrencyTo(context, { currencyFromId: "bitcoin", providers })],
  ])("%s should send one GET with the 10 second timeout", async (_name, call) => {
    await call();

    expect(networkMock).toHaveBeenCalledTimes(1);
    expect(networkMock).toHaveBeenCalledWith(
      expect.objectContaining({ method: "GET", timeout: 10000 }),
    );
  });
});
