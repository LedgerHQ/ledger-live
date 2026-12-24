import { createBaseAccountModule } from "@ledgerhq/account-module-base";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getCoinModuleApi } from "../api";
import { createHoldingsAccountModule } from "@ledgerhq/account-module-holdings";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { a4OptionsOf } from "./a4";
import { getAccountModule, getUtxoAccountModule, isUtxoAccount } from "./host";

jest.mock("@ledgerhq/account-module-base", () => ({
  createBaseAccountModule: jest.fn(() => ({})),
}));
jest.mock("@ledgerhq/account-module-holdings", () => ({
  createHoldingsAccountModule: jest.fn(() => ({})),
}));
jest.mock("./a4", () => ({ a4OptionsOf: jest.fn() }));
jest.mock("../api", () => ({ getCoinModuleApi: jest.fn() }));

const ethereum = getCryptoCurrencyById("ethereum");
const bridgeApi = {};
const a4 = { baseUrl: "https://a4.test", mode: "off" } as const;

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

  it("gives the module the A4 options of the currency", async () => {
    jest.mocked(a4OptionsOf).mockReturnValueOnce(a4);
    await getAccountModule(ethereum, "local", bridgeApi);
    expect(a4OptionsOf).toHaveBeenCalledWith("ethereum");
    expect(createBaseAccountModule).toHaveBeenCalledWith(expect.anything(), {
      includeStakes: false,
      a4,
    });
  });
});

const bitcoin = getCryptoCurrencyById("bitcoin");
const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";

describe("isUtxoAccount", () => {
  it.each([
    ["an extended public key", bitcoin, XPUB, true],
    ["the public key of one address", bitcoin, "02".padEnd(66, "a"), false],
    ["no public key", bitcoin, undefined, false],
    ["an extended public key of another family", ethereum, XPUB, false],
  ])("tells an account keyed on %s", (_, currency, xpub, expected) => {
    expect(isUtxoAccount(currency, xpub)).toBe(expected);
  });
});

describe("getUtxoAccountModule", () => {
  const registerBitcoin = (loadUtxoCoinModule?: () => Promise<never>) =>
    registerCoinModules([{ family: "bitcoin", supportedCoins: [], loadUtxoCoinModule } as never]);

  beforeEach(() => {
    jest.clearAllMocks();
    resetCoinModulesForTests();
  });
  afterAll(() => resetCoinModulesForTests());

  it("creates one module per currency of a family, each with its A4 options", async () => {
    const coinModule = {} as never;
    registerBitcoin(async () => coinModule);
    jest.mocked(a4OptionsOf).mockReturnValueOnce(a4).mockReturnValueOnce(undefined);
    const first = await getUtxoAccountModule(bitcoin);
    const litecoin = await getUtxoAccountModule(getCryptoCurrencyById("litecoin"));

    expect(litecoin).not.toBe(first);
    expect(await getUtxoAccountModule(bitcoin)).toBe(first);
    expect(jest.mocked(a4OptionsOf).mock.calls).toEqual([["bitcoin"], ["litecoin"]]);
    expect(jest.mocked(createHoldingsAccountModule).mock.calls).toEqual([
      [coinModule, { a4 }],
      [coinModule, {}],
    ]);
  });

  it("fails for a family with no UTXO coin module", async () => {
    registerBitcoin();
    await expect(getUtxoAccountModule(bitcoin)).rejects.toThrow(
      "No UTXO coin module for the bitcoin family",
    );
  });

  it("tries again after a coin module that failed to load", async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({});
    registerBitcoin(load);
    await expect(getUtxoAccountModule(bitcoin)).rejects.toThrow("offline");
    await expect(getUtxoAccountModule(bitcoin)).resolves.toBeDefined();
  });
});
