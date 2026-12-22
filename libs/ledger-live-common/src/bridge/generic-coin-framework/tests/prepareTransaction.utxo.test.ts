import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fees } from "../../../families/bitcoin/descriptor/fees";
import { genericPrepareTransaction } from "../prepareTransaction";
import type { GenericTransaction } from "../types";

const RATES: Record<string, bigint> = { fast: 30n, medium: 12n, slow: 3n };
function rateFor({ feePerByte, feesStrategy }: { feePerByte?: bigint; feesStrategy?: string }) {
  return feePerByte ?? RATES[feesStrategy ?? "medium"];
}

const estimateFees = jest.fn(
  async (_context: unknown, _data: unknown, _intent: unknown, options: any) => ({
    value: 141n * rateFor(options.customFeesParameters),
    parameters: {
      feePerByte: rateFor(options.customFeesParameters),
      relayFeePerByte: 1n,
      inputCount: 2,
    },
  }),
);

jest.mock("../account-module/host", () => ({
  ...jest.requireActual("../account-module/host"),
  bindAccountModule: async () => ({
    module: { estimateFees: (...args: unknown[]) => (estimateFees as any)(...args) },
    context: {},
    data: {},
  }),
}));
jest.mock("../account-module/intent", () => ({ toAccountIntent: () => ({ type: "send" }) }));
jest.mock("../bridge", () => ({ getBridgeApi: async () => ({}) }));

const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const account = {
  type: "Account",
  id: "js:2:bitcoin:xpub:native_segwit",
  currency: getCryptoCurrencyById("bitcoin"),
  xpub: XPUB,
  freshAddress: "bc1qtest",
  subAccounts: [],
  pendingOperations: [],
  spendableBalance: new BigNumber(100_000),
} as any;

const transaction: GenericTransaction = {
  family: "bitcoin",
  amount: new BigNumber(10_000),
  recipient: "bc1qrecipient",
  fees: null,
  useAllAmount: false,
  mode: "send",
  feesStrategy: "fast",
} as GenericTransaction;

describe("genericPrepareTransaction for a UTXO account", () => {
  beforeEach(() => estimateFees.mockClear());

  it("hands the bitcoin send flow a fee option per speed and the input count", async () => {
    const prepared = await genericPrepareTransaction("mainnet", "local")(account, transaction);

    expect(fees.presets?.getOptions?.(prepared as never)).toEqual([
      { id: "slow", amount: new BigNumber(3) },
      { id: "medium", amount: new BigNumber(12) },
      { id: "fast", amount: new BigNumber(30) },
    ]);
    expect(fees.custom?.inputs[0].minValue?.getValue(prepared as never)).toBe("1");
    expect(prepared.fees?.toFixed()).toBe(String(141 * 30));
    expect(prepared.feeParameters).toMatchObject({ inputCount: 2 });
  });

  it("estimates each speed once", async () => {
    await genericPrepareTransaction("mainnet", "local")(account, transaction);

    expect(estimateFees).toHaveBeenCalledTimes(3);
  });

  it("returns the same transaction when nothing changed", async () => {
    const prepare = genericPrepareTransaction("mainnet", "local");
    const prepared = await prepare(account, transaction);

    expect(await prepare(account, prepared)).toBe(prepared);
  });

  it("keeps the chosen speed's rate, as the custom fee's starting value", async () => {
    const prepared = await genericPrepareTransaction("mainnet", "local")(account, transaction);

    expect(prepared.feePerByte).toEqual(new BigNumber(30));
    expect(fees.custom?.getInitialValues(prepared as never)).toEqual({ feePerByte: "30" });
  });

  it("prices a custom fee at the rate the user typed, and each speed at its own", async () => {
    const custom = {
      ...transaction,
      ...fees.custom?.buildTransactionPatch({ feePerByte: "7" }),
    } as GenericTransaction;

    const prepared = await genericPrepareTransaction("mainnet", "local")(account, custom);

    expect(prepared.fees?.toFixed()).toBe(String(141 * 7));
    expect(prepared.feePerByte).toEqual(new BigNumber(7));
    expect(estimateFees.mock.calls.map(call => call[3].customFeesParameters)).toEqual([
      expect.objectContaining({ feesStrategy: "custom", feePerByte: 7n }),
      expect.objectContaining({ feesStrategy: "fast", feePerByte: undefined }),
      expect.objectContaining({ feesStrategy: "medium", feePerByte: undefined }),
      expect.objectContaining({ feesStrategy: "slow", feePerByte: undefined }),
    ]);
    expect(fees.presets?.getOptions?.(prepared as never)).toHaveLength(3);
  });

  it("prices a rate a dApp gives without a strategy as given, as develop does", async () => {
    const fromDapp = { ...transaction, feesStrategy: null, feePerByte: new BigNumber(9) };

    const prepared = await genericPrepareTransaction("mainnet", "local")(account, fromDapp);

    expect(prepared.fees?.toFixed()).toBe(String(141 * 9));
    expect(prepared.feePerByte).toEqual(new BigNumber(9));
    expect(estimateFees.mock.calls[0][3].customFeesParameters).toMatchObject({
      feesStrategy: "custom",
      feePerByte: 9n,
    });
  });

  it("keeps the medium preset at its own rate when a dApp gives a rate", async () => {
    const fromDapp = { ...transaction, feesStrategy: null, feePerByte: new BigNumber(9) };

    const prepared = await genericPrepareTransaction("mainnet", "local")(account, fromDapp);

    expect(
      (prepared.networkInfo as any)?.feeItems.items.map((item: any) => item.feePerByte.toFixed()),
    ).toEqual(["30", "12", "3"]);
  });

  it("prices a speed at its own rate, whatever rate the transaction still holds", async () => {
    const prepared = await genericPrepareTransaction("mainnet", "local")(account, {
      ...transaction,
      feesStrategy: "slow",
      feePerByte: new BigNumber(30),
    });

    expect(prepared.fees?.toFixed()).toBe(String(141 * 3));
    expect(prepared.feePerByte).toEqual(new BigNumber(3));
  });
});
