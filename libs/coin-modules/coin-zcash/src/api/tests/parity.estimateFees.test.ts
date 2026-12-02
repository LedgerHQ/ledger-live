/**
 * Parity: `api.estimateFees` against the bridge's `prepareTransaction`, which
 * is where the legacy flow prices a send. The api receives the spendable inputs
 * in the intent's data; they are built here from the same account by the bridge's
 * own funnel (`resolveTransparentUtxos`, `collectSelectableIronwoodNotes`), which
 * is what a consumer holding the account would hand over.
 */
import BigNumber from "bignumber.js";
import type { ZcashConfig, ZcashContext } from "../../config";
import { createApi } from "../index";
import { buildPrepareTransaction } from "../../bridge/prepareTransaction";
import { reserveNotes, _resetReservationsForTest } from "../../bridge/note-reservation";
import { buildZcashIntentData } from "../../bridge/intentData";
import { getWalletAccount } from "../../bridge/getWalletAccount";
import { planSend } from "../../logic/utils/planSend";
import { TEST_CONFIG } from "../../test/coinConfig";
import type {
  BitcoinOutput,
  Transaction,
  ZcashAccount,
  ZcashTransferType,
} from "../../types/bridge";

const T_ADDRESS = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
const U_ADDRESS =
  "u1u2h4ce7e2cn3z4nzur95muq2dl4da9x8h8kdp2l80gm9nl9raj8zzpx79ycjnfvar4v5exea5pqr5y9qsnlp0cdunwf9yjjx5c4q7ar9";
const ACCOUNT_ID = "js:2:zcash:xpub6D:";
const XPUB =
  "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw";

jest.mock("../../bridge/getWalletAccount");
(getWalletAccount as jest.Mock).mockReturnValue({
  params: { index: 0 },
  xpub: {
    storage: {
      getUniquesAddresses: () => [
        { address: "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8", account: 0, index: 0 },
      ],
    },
  },
});

const nullifierAt = (index: number) => index.toString(16).padStart(2, "0").repeat(32);
const note = (amount: number, index: number) => ({
  amount: new BigNumber(amount),
  transfer_type: "incoming",
  memo: "",
  nullifier: nullifierAt(index),
  rho: "ee".repeat(32),
  rseed: "ff".repeat(32),
  cmx: "11".repeat(32),
  position: String(index),
  recipient: "22".repeat(43),
  isSpent: false,
});
const utxo = (value: number, outputIndex: number): BitcoinOutput => ({
  hash: "aa".repeat(32),
  outputIndex,
  blockHeight: 3_425_800,
  address: T_ADDRESS,
  value: new BigNumber(value),
  rbf: false,
  isChange: false,
});

function account(utxos: number[], ironwood: number[], blockHeight?: number): ZcashAccount {
  return {
    type: "Account",
    id: ACCOUNT_ID,
    xpub: XPUB,
    currency: { id: "zcash", name: "Zcash" },
    ...(blockHeight !== undefined && { blockHeight }),
    bitcoinResources: { utxos: utxos.map(utxo) },
    privateInfo: {
      lastProcessedBlock: 3_500_000,
      transactions: [
        {
          id: "932c99c7",
          hex: "00",
          blockHeight: 3_425_862,
          blockHash: "cc".repeat(32),
          timestamp: 1_700_000_000,
          fee: new BigNumber(15_000),
          decryptedData: {
            orchard_outputs: [],
            sapling_outputs: [],
            ironwood_outputs: ironwood.map((amount, i) => note(amount, i + 100)),
          },
        },
      ],
    },
  } as unknown as ZcashAccount;
}

const recipientOf = (t: ZcashTransferType) =>
  t === "transparent" || t === "shielded-to-transparent" ? T_ADDRESS : U_ADDRESS;

const contextWith = (zip2009?: ZcashConfig["zip2009"]): ZcashContext => ({
  config: async () => ({ ...TEST_CONFIG, ...(zip2009 !== undefined && { zip2009 }) }),
  logger: () => {},
});

const big = (v: BigNumber | undefined) => (v === undefined ? undefined : BigInt(v.toFixed(0)));

beforeEach(_resetReservationsForTest);

const outcomes = { sufficient: 0, insufficient: 0, withNotes: 0 };
afterAll(() => {
  // The matrix must exercise priced sends, not only refusals on both sides.
  expect(outcomes.sufficient).toBeGreaterThanOrEqual(40);
  expect(outcomes.insufficient).toBeGreaterThanOrEqual(16);
  expect(outcomes.withNotes).toBeGreaterThanOrEqual(20);
});

const transferTypes: ZcashTransferType[] = [
  "transparent",
  "transparent-to-shielded",
  "shielded-to-transparent",
  "shielded",
];
const cases: [string, { utxos: number[]; ironwood: number[]; amount: number; useAll: boolean }][] =
  [
    [
      "a payment with change",
      { utxos: [100_000, 25_000], ironwood: [30_000, 20_000], amount: 12_000, useAll: false },
    ],
    [
      "a payment needing every input",
      {
        utxos: [10_000, 9_000, 8_000],
        ironwood: [9_000, 8_000, 7_000],
        amount: 15_000,
        useAll: false,
      },
    ],
    ["send-max", { utxos: [100_000, 25_000], ironwood: [30_000, 20_000], amount: 0, useAll: true }],
    [
      "an unaffordable amount",
      { utxos: [5_000], ironwood: [5_000], amount: 50_000, useAll: false },
    ],
    ["an empty account", { utxos: [], ironwood: [], amount: 1_000, useAll: false }],
  ];
const heights: [string, number | undefined, ZcashConfig["zip2009"] | undefined][] = [
  ["before ZIP 2009", 3_000_000, undefined],
  ["after ZIP 2009", 3_700_000, undefined],
  ["ZIP 2009 disabled", 3_700_000, null],
  ["unsynced account", undefined, undefined],
];

describe.each(heights)("estimateFees, %s", (_h, blockHeight, zip2009) => {
  const context = contextWith(zip2009);
  const prepare = buildPrepareTransaction(context);
  const api = createApi("zcash");

  describe.each(transferTypes)("%s", transferType => {
    it.each(cases)("prices %s like the bridge", async (_c, { utxos, ironwood, amount, useAll }) => {
      const acc = account(utxos, ironwood, blockHeight);
      const tx = {
        family: "zcash",
        transferType,
        recipient: recipientOf(transferType),
        amount: new BigNumber(amount),
        useAllAmount: useAll,
      } as Transaction;

      const prepared = await prepare(acc, tx);
      const intent = {
        intentType: "transaction",
        type: "send",
        sender: T_ADDRESS,
        recipient: tx.recipient,
        amount: BigInt(amount),
        useAllAmount: useAll,
        asset: { type: "native" },
        data: buildZcashIntentData(acc, tx),
      } as never;
      const estimate = await api.estimateFees(context, intent);
      const plan = await planSend(context, "zcash", intent);

      const legacySufficient = prepared.zcashFee !== undefined;
      outcomes[legacySufficient ? "sufficient" : "insufficient"]++;
      if ((prepared.selectedNotes ?? []).length > 0) outcomes.withNotes++;
      expect({
        sufficient: estimate.parameters?.sufficient,
        fee: legacySufficient ? estimate.value : undefined,
        change: estimate.parameters?.change,
        amount: estimate.parameters?.amount,
        nullifiers: plan.selectedNotes.map(n => n.nullifier),
      }).toEqual({
        sufficient: legacySufficient,
        fee: big(prepared.zcashFee),
        change: big(prepared.changeAmount),
        amount: big(prepared.amount),
        nullifiers: (prepared.selectedNotes ?? []).map(n => n.nullifier),
      });
    });
  });
});

describe("estimateFees parameters", () => {
  it("never carry a selection detail: they are stored on the transaction and serialized by swap", async () => {
    const context = contextWith();
    for (const transferType of transferTypes) {
      const acc = account([60_000, 25_000], [30_000, 20_000], 3_700_000);
      const tx = {
        family: "zcash",
        transferType,
        recipient: recipientOf(transferType),
        amount: new BigNumber(20_000),
        useAllAmount: false,
      } as Transaction;
      const data = buildZcashIntentData(acc, tx);
      const estimate = await createApi("zcash").estimateFees(context, {
        intentType: "transaction",
        type: "send",
        sender: T_ADDRESS,
        recipient: tx.recipient,
        amount: 20_000n,
        asset: { type: "native" },
        data,
      } as never);
      expect(Object.keys(estimate.parameters ?? {}).sort()).toEqual([
        "amount",
        "change",
        "marginalFee",
        "sufficient",
      ]);
      const serialized = JSON.stringify(estimate.parameters, (_k, v) =>
        typeof v === "bigint" ? v.toString() : v,
      );
      for (const n of data.notes ?? []) expect(serialized).not.toContain(n.nullifier);
      for (const u of data.utxos ?? []) expect(serialized).not.toContain(u.hash);
    }
  });
});

describe("estimateFees, notes reserved by an in-flight send", () => {
  it("prices around them like the bridge, once the consumer leaves them out", async () => {
    const context = contextWith();
    const acc = account([], [30_000, 20_000, 15_000], 3_700_000);
    reserveNotes(ACCOUNT_ID, "76ec3b38", [nullifierAt(100)]);
    const tx = {
      family: "zcash",
      transferType: "shielded",
      recipient: U_ADDRESS,
      amount: new BigNumber(25_000),
      useAllAmount: false,
    } as Transaction;

    const prepared = await buildPrepareTransaction(context)(acc, tx);
    const intent = {
      intentType: "transaction",
      type: "send",
      sender: T_ADDRESS,
      recipient: U_ADDRESS,
      amount: 25_000n,
      asset: { type: "native" },
      data: buildZcashIntentData(acc, tx),
    } as never;
    const estimate = await createApi("zcash").estimateFees(context, intent);
    const selected = (await planSend(context, "zcash", intent)).selectedNotes.map(n => n.nullifier);

    expect(estimate.value).toBe(big(prepared.zcashFee));
    expect(selected).toEqual(prepared.selectedNotes?.map(n => n.nullifier));
    expect(selected).not.toContain(nullifierAt(100));
  });
});
