import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { makeSync } from "../jsHelpers";
import { getCoinFrameworkAccountBridge } from "./accountBridge";
import { getCoinFrameworkCurrencyBridge } from "./currencyBridge";
import { accountModuleConfig } from "./account-module/config";

jest.mock("../jsHelpers", () => ({
  ...jest.requireActual("../jsHelpers"),
  makeSync: jest.fn(actual => actual),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers", () => ({
  ...jest.requireActual("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers"),
  makeScanAccounts: jest.fn(actual => actual),
}));
jest.mock("./signer", () => ({ getSigner: jest.fn(async () => ({ getAddress: jest.fn() })) }));
jest.mock("./accountRawAssign", () => ({ getAccountRawAssignHooks: jest.fn(async () => ({})) }));

function mockPath(path: string) {
  return () => () => path;
}
jest.mock("./getAccountShape", () => ({ genericGetAccountShape: mockPath("bridge") }));
jest.mock("./prepareTransaction", () => ({ genericPrepareTransaction: mockPath("bridge") }));
jest.mock("./getTransactionStatus", () => ({ genericGetTransactionStatus: mockPath("bridge") }));
jest.mock("./estimateMaxSpendable", () => ({ genericEstimateMaxSpendable: mockPath("bridge") }));
jest.mock("./broadcast", () => ({ genericBroadcast: mockPath("bridge") }));
jest.mock("./signOperation", () => ({ genericSignOperation: () => mockPath("bridge") }));
jest.mock("./account-module/bridge", () => ({
  genericGetAccountShape: mockPath("module"),
  genericPrepareTransaction: mockPath("module"),
  genericGetTransactionStatus: mockPath("module"),
  genericEstimateMaxSpendable: mockPath("module"),
  genericBroadcast: mockPath("module"),
  genericSignOperation: () => mockPath("module"),
}));

const KEY = "config_generic_account_module";
const stellar = getCryptoCurrencyById("stellar");
const account = { type: "Account", currency: stellar } as any;

async function pathsTaken() {
  const bridge = await getCoinFrameworkAccountBridge("mainnet", "local");
  await getCoinFrameworkCurrencyBridge("mainnet", "local");
  const { getAccountShape: sync } = jest.mocked(makeSync).mock.calls.at(-1)![0] as any;
  const { getAccountShape: scan } = jest
    .mocked(jest.requireMock("@ledgerhq/ledger-wallet-framework/bridge/jsHelpers").makeScanAccounts)
    .mock.calls.at(-1)![0] as any;
  const info = { currency: stellar };
  return {
    sync: sync(info, {}),
    scan: scan(info, {}),
    prepare: (bridge.prepareTransaction as any)(account, {}),
    status: (bridge.getTransactionStatus as any)(account, {}),
    max: (bridge.estimateMaxSpendable as any)({ account }),
    sign: (bridge.signOperation as any)({ account }),
    broadcast: (bridge.broadcast as any)({ account }),
  };
}

describe("the generic bridge's account module gate", () => {
  beforeAll(() => {
    LiveConfig.setConfig(accountModuleConfig);
  });

  afterEach(() => {
    LiveConfig.setOverride(KEY, undefined);
  });

  it("keeps every step on the bridge when no currency is listed", async () => {
    const taken = await pathsTaken();

    expect(new Set(Object.values(taken))).toEqual(new Set(["bridge"]));
  });

  it("sends every step of a listed currency through the account module", async () => {
    LiveConfig.setOverride(KEY, { currencies: ["stellar"] });

    const taken = await pathsTaken();

    expect(new Set(Object.values(taken))).toEqual(new Set(["module"]));
  });

  it("keeps another currency on the bridge when one is listed", async () => {
    LiveConfig.setOverride(KEY, { currencies: ["tezos"] });

    const taken = await pathsTaken();

    expect(new Set(Object.values(taken))).toEqual(new Set(["bridge"]));
  });
});
