import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  resetCoinModuleCallObservers,
  setCoinModuleCallObserver,
  type CoinModuleCallEvent,
} from "@features/platform-coin-observability";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { genericGetAccountShape } from "../getAccountShape";
import { utxoGetAccountShape } from "./getUtxoAccountShape";
import { ME, XPUB, blockAt } from "./storage.fixtures";

jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => true,
}));
jest.mock("./a4", () => ({ a4OptionsOf: () => undefined }));
jest.mock("../operationHistoryBound", () => ({ resolveOperationHistoryBound: () => ({}) }));
jest.mock("../accountRawAssign", () => ({ getAccountRawAssignHooks: async () => ({}) }));
jest.mock("../bridge", () => ({ getBridgeApi: async () => ({}) }));

const nodeDown = Object.assign(new Error("node down"), { name: "NodeDown" });
const failing = async () => {
  throw nodeDown;
};

let events: CoinModuleCallEvent[];
const failures = () => events.filter(({ status }) => status === "failure");

const infoOf = (currencyId: string) =>
  ({
    address: ME,
    currency: getCryptoCurrencyById(currencyId),
    derivationMode: "",
    derivationPath: "44'/0'/0'/0/0",
    index: 0,
  }) as never;
const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

beforeEach(() => {
  events = [];
  setCoinModuleCallObserver(event => events.push(event));
  resetCoinModulesForTests();
});
afterEach(() => resetCoinModuleCallObservers());
afterAll(() => resetCoinModulesForTests());

describe("a failed sync of a listed currency", () => {
  it("reports one failure of a single-address coin module", async () => {
    const coinModule = {
      lastBlock: async () => blockAt(100),
      getBalance: failing,
      listOperations: async () => ({ items: [] }),
    };
    registerCoinModules([
      { family: "evm", supportedCoins: [], loadLocalApi: async () => () => coinModule } as never,
    ]);

    await expect(
      genericGetAccountShape("evm", "local")(infoOf("polygon"), syncConfig),
    ).rejects.toThrow();

    expect(failures()).toEqual([
      expect.objectContaining({
        method: "getBalance",
        network: "polygon",
        family: "evm",
        errorName: "NodeDown",
      }),
    ]);
  });

  it("reports one failure of a UTXO coin module, for the currency read", async () => {
    const coinModule = {
      lastBlock: failing,
      deriveAddress: async () => "address",
      listOperations: async () => ({ items: [] }),
      listPendingOperations: async () => [],
    };
    registerCoinModules([
      {
        family: "bitcoin",
        supportedCoins: [],
        loadUtxoCoinModule: async () => coinModule,
      } as never,
    ]);

    await expect(
      utxoGetAccountShape("bitcoin", XPUB)(infoOf("litecoin"), syncConfig),
    ).rejects.toThrow("node down");

    expect(failures()).toEqual([
      expect.objectContaining({
        method: "lastBlock",
        network: "litecoin",
        family: "bitcoin",
        errorName: "NodeDown",
      }),
    ]);
  });
});
