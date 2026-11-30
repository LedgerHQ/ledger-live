/**
 * POC, R5: a Zcash intent carries the UFVK and decrypted notes. Without a local
 * module, the resolver must fail instead of falling back to the coin service, which
 * would receive them in the request body.
 */
import { getCoinModuleApi } from "./index";
import { loadLocalApiForFamily } from "../../../coin-modules/registry";
import { getNetworkCoinModuleApi } from "./network/network-coin-service";
import { findCryptoCurrencyByNetwork } from "../utils";

jest.mock("../../../coin-modules/registry", () => ({ loadLocalApiForFamily: jest.fn() }));
jest.mock("./network/network-coin-service", () => ({
  getNetworkCoinModuleApi: jest.fn(() => ({})),
}));
jest.mock("../utils", () => ({ findCryptoCurrencyByNetwork: jest.fn() }));

const currency = (id: string, family: string) =>
  (findCryptoCurrencyByNetwork as jest.Mock).mockReturnValue({ id, family });

beforeEach(() => jest.clearAllMocks());

describe("getCoinModuleApi, local-only families", () => {
  it.each(["local", "remote"])(
    "never hands a Zcash intent to the coin service (kind %s)",
    async kind => {
      currency("zcash", "zcash");
      (loadLocalApiForFamily as jest.Mock).mockResolvedValue(undefined);

      await expect(getCoinModuleApi("zcash", kind)).rejects.toThrow(
        "served by its local coin module only",
      );
      expect(getNetworkCoinModuleApi).not.toHaveBeenCalled();
    },
  );

  it("serves Zcash from its local module when one is registered", async () => {
    currency("zcash", "zcash");
    const local = { lastBlock: jest.fn() };
    (loadLocalApiForFamily as jest.Mock).mockResolvedValue(() => local);

    await getCoinModuleApi("zcash", "local");
    expect(getNetworkCoinModuleApi).not.toHaveBeenCalled();
  });

  it("still falls back to the coin service for other families", async () => {
    currency("ripple", "xrp");
    (loadLocalApiForFamily as jest.Mock).mockResolvedValue(undefined);

    await getCoinModuleApi("ripple", "local");
    expect(getNetworkCoinModuleApi).toHaveBeenCalledWith("ripple");
  });
});
