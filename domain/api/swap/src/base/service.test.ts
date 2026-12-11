import { swapApi, swapApiExtra } from "./api";
import { swapService } from "./service";

const common = { ledgerClientVersion: "test" };
const own = { getSwapApiBaseUrl: () => "https://swap.test" };

describe("swapService", () => {
  it("registers the swap api", () => {
    expect(swapService(() => own).api).toBe(swapApi);
  });

  it("builds the same extraArgument as swapApiExtra, with the common config", () => {
    expect(swapService(() => own).buildExtra(common)).toEqual(swapApiExtra({ ...own, ...common }));
  });

  it("reads its own config only when buildExtra runs", () => {
    const readTooEarly = () => {
      throw new Error("read too early");
    };

    const service = swapService(readTooEarly);

    expect(() => service.buildExtra(common)).toThrow("read too early");
  });
});
