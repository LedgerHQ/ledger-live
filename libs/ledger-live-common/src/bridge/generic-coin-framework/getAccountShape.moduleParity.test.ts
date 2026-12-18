import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { genericGetAccountShape } from "./getAccountShape";

jest.mock("@ledgerhq/logs");

let listed = false;
jest.mock("./account-module/config", () => ({
  ...jest.requireActual("./account-module/config"),
  isListedAccountModuleCurrency: () => listed,
}));

const ADDRESS = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";
const PAYMASTER = "0x3333333333333333333333333333333333333333";

function coreOperation(
  hash: string,
  height: number,
  type: "IN" | "OUT",
  value: bigint,
  fees: bigint,
  failed = false,
  feesPayer: string | null = type === "OUT" ? ADDRESS : OTHER,
) {
  return {
    id: `${hash}-${type}`,
    type,
    value,
    asset: { type: "native" },
    senders: [type === "OUT" ? ADDRESS : OTHER],
    recipients: [type === "OUT" ? OTHER : ADDRESS],
    tx: {
      hash,
      fees,
      ...(feesPayer === null ? {} : { feesPayer }),
      failed,
      date: new Date(Date.UTC(2026, 0, height)),
      block: { height, hash: `block-${height}`, time: new Date(Date.UTC(2026, 0, height)) },
    },
  };
}

let operations: ReturnType<typeof coreOperation>[] = [];

function mockOperations() {
  return operations;
}

jest.mock("./api", () => ({
  getCoinModuleApi: async () => ({
    lastBlock: async () => ({
      height: 10,
      hash: "block-10",
      time: new Date(Date.UTC(2026, 0, 10)),
    }),
    getBalance: async () => [{ asset: { type: "native" }, value: 579n, locked: 0n }],
    listOperations: async () => ({ items: mockOperations(), next: undefined }),
  }),
}));

let excludesFeesPaidByOthers = false;
function mockBridgeApi() {
  return { refreshOperations: undefined, excludesFeesPaidByOthers };
}

jest.mock("./bridge", () => ({
  getBridgeApi: async () => mockBridgeApi(),
}));

jest.mock("./accountRawAssign", () => ({ getAccountRawAssignHooks: async () => ({}) }));

jest.mock("./a4/config", () => ({
  ...jest.requireActual("./a4/config"),
  resolveA4ChainConfig: () => ({ read: false, register: false, environment: "prd" }),
}));

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
} as never);

const currency = getCryptoCurrencyById("ethereum");

const viaBridge = false;
const viaModule = true;

async function shapeOf(throughModule: boolean) {
  listed = throughModule;
  return genericGetAccountShape("mainnet", "local")(
    {
      address: ADDRESS,
      currency,
      derivationMode: "",
      index: 0,
      derivationPath: "44'/60'/0'/0/0",
      initialAccount: undefined,
    } as never,
    { paginationConfig: {} } as never,
  );
}

describe("the account module path against the bridge path", () => {
  afterEach(() => {
    excludesFeesPaidByOthers = false;
  });

  it("builds the same account from the same coin module", async () => {
    operations = [
      coreOperation("h2", 2, "OUT", 400n, 21n),
      coreOperation("h1", 1, "OUT", 50n, 21n, true),
    ];

    const fromBridge = await shapeOf(viaBridge);
    const { accountModule, ...fromModule } = await shapeOf(viaModule);

    expect(accountModule).toBeDefined();
    expect(fromModule).toEqual(fromBridge);
  });

  it("charges no fee when the coin module names no payer, where the bridge path charges it", async () => {
    operations = [coreOperation("h1", 1, "OUT", 400n, 21n, false, null)];

    const [fromBridge] = (await shapeOf(viaBridge)).operations ?? [];
    const [fromModule] = (await shapeOf(viaModule)).operations ?? [];

    expect([fromBridge?.fee.toFixed(), fromBridge?.value.toFixed()]).toEqual(["21", "421"]);
    expect([fromModule?.fee.toFixed(), fromModule?.value.toFixed()]).toEqual(["0", "400"]);
  });

  it("leaves the fee of an incoming operation at 0, where the bridge path shows the transaction fee", async () => {
    operations = [coreOperation("h1", 1, "IN", 1_000n, 21n)];

    const [fromBridge] = (await shapeOf(viaBridge)).operations ?? [];
    const [fromModule] = (await shapeOf(viaModule)).operations ?? [];

    expect([fromBridge?.fee.toFixed(), fromBridge?.value.toFixed()]).toEqual(["21", "1000"]);
    expect([fromModule?.fee.toFixed(), fromModule?.value.toFixed()]).toEqual(["0", "1000"]);
  });

  it("leaves out of a send the fee a paymaster paid, on both paths", async () => {
    excludesFeesPaidByOthers = true;
    operations = [coreOperation("h1", 1, "OUT", 400n, 21n, false, PAYMASTER)];

    const [fromBridge] = (await shapeOf(viaBridge)).operations ?? [];
    const [fromModule] = (await shapeOf(viaModule)).operations ?? [];

    expect(fromBridge?.value.toFixed()).toBe("400");
    expect(fromModule?.value.toFixed()).toBe("400");
  });
});
