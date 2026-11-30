/**
 * POC parity: `api.validateIntent` against the bridge's `getTransactionStatus`.
 * Each side runs its own preparation first, as the send flow does: the bridge's
 * `prepareTransaction`, and for the api `estimateFees`, whose estimate the
 * generic flow passes back as `customFees`.
 */
import BigNumber from "bignumber.js";
import { createApi } from "../index";
import { buildPrepareTransaction } from "../../bridge/prepareTransaction";
import { buildGetTransactionStatus } from "../../bridge/getTransactionStatus";
import { buildZcashIntentData } from "../../bridge/intentData";
import { getWalletAccount } from "../../bridge/getWalletAccount";
import { _resetReservationsForTest } from "../../bridge/note-reservation";
import { testContext } from "../../test/coinConfig";
import type {
  BitcoinOutput,
  Transaction,
  ZcashAccount,
  ZcashTransferType,
} from "../../types/bridge";

jest.mock("../../bridge/getWalletAccount");

const T1 = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
const T2 = "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F";
const U =
  "u1u2h4ce7e2cn3z4nzur95muq2dl4da9x8h8kdp2l80gm9nl9raj8zzpx79ycjnfvar4v5exea5pqr5y9qsnlp0cdunwf9yjjx5c4q7ar9";
const SAPLING = "zs1z7rejlpsa98s2rrrfkwmaxu53e4ue0ulcrw0h4x5g8jl04tak0d3mm47vdtahatqrlkngh9sly";
const XPUB =
  "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw";

(getWalletAccount as jest.Mock).mockReturnValue({
  params: { index: 0 },
  xpub: { storage: { getUniquesAddresses: () => [{ address: T1, account: 0, index: 0 }] } },
});

const note = (amount: number, i: number) => ({
  amount: new BigNumber(amount),
  transfer_type: "incoming",
  memo: "",
  nullifier: i.toString(16).padStart(4, "0").repeat(16),
  rho: "ee".repeat(32),
  rseed: "ff".repeat(32),
  cmx: "11".repeat(32),
  position: String(i),
  recipient: "22".repeat(43),
  isSpent: false,
});
const utxo = (value: number, outputIndex: number): BitcoinOutput => ({
  hash: "aa".repeat(32),
  outputIndex,
  blockHeight: 3_425_800,
  address: T1,
  value: new BigNumber(value),
  rbf: false,
  isChange: false,
});

type Funds = { utxos?: number[]; notes?: number[]; ufvk?: string | null; synced?: boolean };
function account({
  utxos = [60_000, 25_000],
  notes = [30_000, 20_000, 9_000],
  ufvk = "uview1k",
  synced = true,
}: Funds = {}) {
  return {
    type: "Account",
    id: "js:2:zcash:xpub6D:",
    xpub: XPUB,
    currency: { id: "zcash", name: "Zcash" },
    blockHeight: 3_700_000,
    pendingOperations: [],
    bitcoinResources: { utxos: utxos.map(utxo) },
    ...(synced && {
      privateInfo: {
        ufvk,
        lastProcessedBlock: 3_700_000,
        transactions: [
          {
            id: "t",
            hex: "00",
            blockHeight: 3_425_862,
            blockHash: "cc".repeat(32),
            timestamp: 1,
            fee: new BigNumber(0),
            decryptedData: {
              orchard_outputs: [],
              sapling_outputs: [],
              ironwood_outputs: notes.map((a, i) => note(a, i + 100)),
            },
          },
        ],
      },
    }),
  } as unknown as ZcashAccount;
}

const defaultRecipient = (t: ZcashTransferType) =>
  t === "transparent" || t === "shielded-to-transparent" ? T2 : U;

type Case = { amount?: number; useAll?: boolean; recipient?: string; memo?: string; funds?: Funds };
const cases: [string, Case][] = [
  ["a payment", {}],
  ["send-max", { amount: 0, useAll: true }],
  ["a zero amount", { amount: 0 }],
  ["an unaffordable amount", { amount: 10_000_000 }],
  ["a dust amount", { amount: 30 }],
  ["a memo over 512 bytes", { memo: "x".repeat(600) }],
  ["no recipient", { recipient: "" }],
  ["an invalid recipient", { recipient: "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7G" }],
  ["a Sapling recipient", { recipient: SAPLING }],
  ["a shielded recipient without the UFVK", { recipient: U, funds: { ufvk: null } }],
  ["an account with no shielded sync state", { funds: { synced: false } }],
  [
    "a send too large for one transaction",
    { amount: 35_000, funds: { utxos: Array(40).fill(1_000), notes: Array(40).fill(1_000) } },
  ],
];

const describeErrors = (errors: Record<string, Error>) =>
  Object.fromEntries(Object.entries(errors).map(([k, e]) => [k, `${e.name}: ${e.message}`]));

const big = (v: BigNumber) => BigInt(v.toFixed(0));

beforeEach(_resetReservationsForTest);

const outcomes = { withErrors: 0, clean: 0 };
const seen = new Set<string>();
afterAll(() => {
  expect(outcomes.clean).toBeGreaterThanOrEqual(6);
  expect(outcomes.withErrors).toBeGreaterThanOrEqual(30);
  // Every error the bridge can report is produced, and matched, somewhere in the matrix.
  expect([...seen].sort()).toEqual(
    [
      "account:Error: Shielded sync not complete",
      "amount:Error: Amount must be positive",
      "amount:Error: Insufficient shielded balance",
      "amount:NotEnoughBalance",
      "amount:ZcashAmountBelowDustThreshold",
      "amount:ZcashSendTooLarge",
      "recipient:InvalidAddress",
      "recipient:RecipientRequired",
      "recipient:ZcashSaplingRecipientNotSupported",
      "recipient:ZcashShieldedKeyMissing",
      "transaction:ZcashMemoTooLong",
    ].sort(),
  );
});

describe.each([
  "transparent",
  "transparent-to-shielded",
  "shielded-to-transparent",
  "shielded",
] as ZcashTransferType[])("validateIntent, %s", transferType => {
  const api = createApi("zcash");
  const prepare = buildPrepareTransaction(testContext);
  const status = buildGetTransactionStatus(testContext);

  it.each(cases)("reports %s like the bridge", async (_label, c) => {
    const acc = account(c.funds);
    const tx = {
      family: "zcash",
      transferType,
      recipient: c.recipient ?? defaultRecipient(transferType),
      amount: new BigNumber(c.amount ?? 20_000),
      useAllAmount: !!c.useAll,
      ...(c.memo !== undefined && { memo: c.memo }),
    } as Transaction;

    const prepared = await prepare(acc, tx);
    const legacy = await status(acc, prepared);

    const intent = {
      intentType: "transaction",
      type: "send",
      sender: T1,
      recipient: tx.recipient,
      amount: big(prepared.amount),
      useAllAmount: !!c.useAll,
      asset: { type: "native" },
      ...(c.memo !== undefined && { memo: { type: "string", kind: "text", value: c.memo } }),
      data: buildZcashIntentData(acc, prepared),
    } as never;
    const estimate = await api.estimateFees(testContext, intent);
    const validation = await api.validateIntent(testContext, intent, [], { customFees: estimate });

    outcomes[Object.keys(legacy.errors).length > 0 ? "withErrors" : "clean"]++;
    for (const [k, e] of Object.entries(legacy.errors)) {
      seen.add(e.name === "Error" ? `${k}:Error: ${e.message}` : `${k}:${e.name}`);
    }
    expect({
      errors: describeErrors(validation.errors),
      estimatedFees: validation.estimatedFees,
      amount: validation.amount,
      totalSpent: validation.totalSpent,
    }).toEqual({
      errors: describeErrors(legacy.errors),
      estimatedFees: big(legacy.estimatedFees),
      amount: big(legacy.amount),
      totalSpent: big(legacy.totalSpent),
    });
  });
});
