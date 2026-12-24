import { createBaseAccountModule } from "@ledgerhq/account-module-base";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getCoinModuleApi } from "../api";
import { getAccountModule } from "./host";

jest.mock("@ledgerhq/account-module-base", () => ({
  createBaseAccountModule: jest.fn(() => ({})),
}));
jest.mock("../api", () => ({ getCoinModuleApi: jest.fn() }));

const ethereum = getCryptoCurrencyById("ethereum");
const bridgeApi = {};

describe("getAccountModule", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCoinModuleApi).mockResolvedValue({} as never);
  });

  it("creates one module per coin module", async () => {
    jest.mocked(getCoinModuleApi).mockResolvedValueOnce({} as never);
    const first = await getAccountModule(ethereum, "local", bridgeApi);
    const second = await getAccountModule(ethereum, "local", bridgeApi);
    const third = await getAccountModule(ethereum, "local", bridgeApi);

    expect(second).not.toBe(first);
    expect(third).toBe(second);
    expect(createBaseAccountModule).toHaveBeenCalledTimes(2);
  });

  it("tries again after a coin module that failed to load", async () => {
    jest.mocked(getCoinModuleApi).mockRejectedValueOnce(new Error("offline"));

    await expect(getAccountModule(ethereum, "local", bridgeApi)).rejects.toThrow("offline");
    await expect(getAccountModule(ethereum, "local", bridgeApi)).resolves.toBeDefined();
  });

  it("reads the stakes and gives the balance options of a family that declares them", async () => {
    const balanceOptions = { knownValidatorIds: [] };
    await getAccountModule(ethereum, "local", { stakingSupported: true, balanceOptions });
    expect(createBaseAccountModule).toHaveBeenCalledWith(expect.anything(), {
      includeStakes: true,
      balanceOptions,
    });
  });
});
