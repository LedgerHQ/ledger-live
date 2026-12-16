import network from "@ledgerhq/live-network";
import { fetchEstimatedFees } from "./api";

jest.mock("@ledgerhq/live-network");

const mockedNetwork = jest.mocked(network);

const FEES = { gas_limit: 1000, gas_fee_cap: "100", gas_premium: "10", nonce: 3 };

describe("fetchEstimatedFees", () => {
  beforeEach(() => {
    mockedNetwork.mockReset();
    mockedNetwork.mockResolvedValue({ data: FEES } as Awaited<ReturnType<typeof network>>);
  });

  it("reuses the estimate of the same message", async () => {
    const request = { from: "f1reuse", to: "f4contract", methodNum: 3844450837, params: "0xaa" };

    await fetchEstimatedFees(request);
    await fetchEstimatedFees({ ...request });

    expect(mockedNetwork).toHaveBeenCalledTimes(1);
  });

  it("estimates again when the token amount changes", async () => {
    const request = { from: "f1params", to: "f4contract", methodNum: 3844450837, value: "0" };

    await fetchEstimatedFees({ ...request, params: "0xtransfer0" });
    await fetchEstimatedFees({ ...request, params: "0xtransfer5" });

    expect(mockedNetwork).toHaveBeenCalledTimes(2);
  });

  it("estimates again when the native value or the method changes", async () => {
    const request = { from: "f1value", to: "f1recipient", methodNum: 0, value: "1" };

    await fetchEstimatedFees(request);
    await fetchEstimatedFees({ ...request, value: "2" });
    await fetchEstimatedFees({ ...request, value: "2", methodNum: 3844450837 });

    expect(mockedNetwork).toHaveBeenCalledTimes(3);
  });
});
