import { craftIronwoodTransaction, craftTransaction } from "./craftTransaction";
import { combine } from "./combine";
import { contextWithZaino, TEST_ZAINO_ENDPOINT, testContext } from "../../test/coinConfig";
import type { CraftPlan, IronwoodCraftPlan } from "./craftTransaction";
import {
  ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT,
  ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT,
} from "../network";

const buildTransaction = jest.fn(async () => ({ pcztHex: "01", nActionsOrchard: 2 }));
const buildIronwoodTransaction = jest.fn(async () => ({ pcztHex: "02", nActionsIronwood: 2 }));
const finalizeTransaction = jest.fn(async () => ({ txHex: "raw", txid: "id" }));
const createZCashClient = jest.fn();

jest.mock(
  "@ledgerhq/coin-zcash/network/ZCash",
  () => ({ createZCashClient: (...args: unknown[]) => createZCashClient(...args) }),
  { virtual: true },
);

const client = () => ({ buildTransaction, buildIronwoodTransaction, finalizeTransaction });

const plan: IronwoodCraftPlan = {
  ufvk: "uview1key",
  accountIndex: 0,
  feeZat: "15000",
  spends: [],
  transparentInputs: [],
  outputs: [{ address: "u1recipient", valueZat: "50000" }],
} as unknown as IronwoodCraftPlan;

beforeEach(() => {
  jest.clearAllMocks();
  createZCashClient.mockImplementation(() => client());
});

describe("craftTransaction", () => {
  it("builds a PCZT v1 through the engine, on the endpoint it is given", async () => {
    expect(await craftTransaction(testContext, "zcash", plan)).toEqual({
      pcztHex: "01",
      nActionsOrchard: 2,
    });

    expect(buildTransaction).toHaveBeenCalledWith({
      ...plan,
      ...TEST_ZAINO_ENDPOINT,
      seedFingerprint: "00".repeat(32),
      nu8ActivationHeight: ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT,
    });
    expect(buildIronwoodTransaction).not.toHaveBeenCalled();
  });

  it("carries the currency's network into the build arguments", async () => {
    await craftTransaction(contextWithZaino("https://testnet.zec.rocks"), "zcash_testnet", plan);

    expect(buildTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ grpcUrl: "https://testnet.zec.rocks", network: "testnet" }),
    );
  });

  it.each([
    ["craftTransaction", craftTransaction, buildTransaction],
    ["craftIronwoodTransaction", craftIronwoodTransaction, buildIronwoodTransaction],
  ])("%s passes the network's NU8 activation height", async (_name, craft, build) => {
    await craft(testContext, "zcash", plan);

    expect(build).toHaveBeenCalledWith(
      expect.objectContaining({ nu8ActivationHeight: ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT }),
    );
  });

  it("keeps the network's NU8 activation height over one smuggled into the plan", async () => {
    const smuggled = { ...plan, nu8ActivationHeight: 1 } as unknown as typeof plan;

    await craftTransaction(testContext, "zcash", smuggled);

    expect(buildTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ nu8ActivationHeight: ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT }),
    );
  });

  it("passes the testnet NU8 activation height on testnet", async () => {
    await craftTransaction(testContext, "zcash_testnet", plan);

    expect(buildTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ nu8ActivationHeight: ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT }),
    );
  });

  it("passes no NU8 activation height on regtest", async () => {
    await craftTransaction(testContext, "zcash_regtest", plan);

    expect(buildTransaction).toHaveBeenCalledWith(
      expect.not.objectContaining({ nu8ActivationHeight: expect.anything() }),
    );
  });

  it("prefers a caller-supplied seed fingerprint over the placeholder", async () => {
    await craftTransaction(testContext, "zcash", { ...plan, seedFingerprint: "ab".repeat(32) });

    expect(buildTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ seedFingerprint: "ab".repeat(32) }),
    );
  });

  it("builds a transparent send from the account pubkey alone, with no viewing key", async () => {
    const transparentPlan: CraftPlan = {
      transparentAccountPubkey: "ab".repeat(65),
      accountIndex: 0,
      feeZat: "10000",
      spends: [],
      transparentInputs: [],
      outputs: [{ address: "t1recipient", valueZat: "50000" }],
    } as unknown as CraftPlan;

    await craftTransaction(testContext, "zcash", transparentPlan);

    expect(buildTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ transparentAccountPubkey: "ab".repeat(65) }),
    );
    expect(buildTransaction).toHaveBeenCalledWith(
      expect.not.objectContaining({ ufvk: expect.anything() }),
    );
  });

  it("reports an engine that cannot build, rather than failing later", async () => {
    createZCashClient.mockImplementation(() => ({ finalizeTransaction }));

    await expect(craftTransaction(testContext, "zcash", plan)).rejects.toThrow(
      "Shielded Zcash transactions are not supported in this environment",
    );
  });
});

describe("craftIronwoodTransaction", () => {
  it("builds through the V6 builder, the only encoding an Ironwood bundle fits in", async () => {
    expect(await craftIronwoodTransaction(testContext, "zcash", plan)).toEqual({
      pcztHex: "02",
      nActionsIronwood: 2,
    });

    expect(buildIronwoodTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ ...plan, network: "mainnet" }),
    );
    expect(buildTransaction).not.toHaveBeenCalled();
  });

  it("reports an engine with no V6 builder", async () => {
    createZCashClient.mockImplementation(() => ({ buildTransaction }));

    await expect(craftIronwoodTransaction(testContext, "zcash", plan)).rejects.toThrow(
      "Zcash V6 (Ironwood) transactions are not supported in this environment",
    );
  });
});

describe("combine", () => {
  const signatures = {
    pczt: "01",
    orchardSignatures: ["aa".repeat(64)],
    transparentSignatures: ["bb".repeat(64)],
  };

  it("injects the device signatures and extracts the signed transaction", async () => {
    expect(await combine(testContext, "zcash", signatures)).toEqual({ txHex: "raw", txid: "id" });
    expect(finalizeTransaction).toHaveBeenCalledWith(signatures);
  });

  it("reports an engine that cannot finalize", async () => {
    createZCashClient.mockImplementation(() => ({ buildTransaction }));

    await expect(combine(testContext, "zcash", signatures)).rejects.toThrow(
      "Shielded Zcash transactions are not supported in this environment",
    );
  });
});
