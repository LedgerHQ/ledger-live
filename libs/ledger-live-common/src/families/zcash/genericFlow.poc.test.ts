/**
 * POC, R4: the generic coin framework's real prepareTransaction and signOperation,
 * fed by the Zcash BridgeApi (intent data built from the account), against the
 * legacy Zcash bridge on the same account. Only the native engine is replaced, by
 * a client recording what each path asks it to build.
 */
import BigNumber from "bignumber.js";
import { lastValueFrom } from "rxjs";
import { toArray } from "rxjs/operators";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import cryptoFactory from "@ledgerhq/wallet-btc/crypto/factory";
import { createApi } from "@ledgerhq/coin-zcash/api/index";
import { buildPrepareTransaction } from "@ledgerhq/coin-zcash/bridge/prepareTransaction";
import { buildSignOperation } from "@ledgerhq/coin-zcash/bridge/signOperation";
import {
  getReservedNullifiers,
  _resetReservationsForTest,
} from "@ledgerhq/coin-zcash/bridge/note-reservation";
import { pendingSpentOutpoints } from "@ledgerhq/coin-zcash/bridge/statusHelpers";
import { signCraftedTransaction } from "@ledgerhq/coin-zcash/bridge/signCraftedTransaction";
import type {
  Transaction,
  ZcashAccount,
  ZcashTransferType,
} from "@ledgerhq/coin-zcash/types/bridge";
import { genericPrepareTransaction } from "../../bridge/generic-coin-framework/prepareTransaction";
import { genericSignOperation } from "../../bridge/generic-coin-framework/signOperation";
import { genericGetTransactionStatus } from "../../bridge/generic-coin-framework/getTransactionStatus";
import { applyMemoToTransaction } from "../../bridge/descriptor/send/memo";
import { getCoinModuleApi } from "../../bridge/generic-coin-framework/api";
import { getBridgeApi } from "../../bridge/generic-coin-framework/bridge";
import zcashBridge from "./bridge/api";

const CONFIG = {
  status: { type: "active" },
  zaino: { url: "https://zaino.test.invalid" },
  explorer: { url: "https://explorer.test.invalid" },
};
const context = { config: async () => CONFIG, logger: () => {} };

jest.mock("../../bridge/generic-coin-framework/api", () => ({ getCoinModuleApi: jest.fn() }));
jest.mock("../../bridge/generic-coin-framework/bridge", () => ({ getBridgeApi: jest.fn() }));
jest.mock("../../bridge/generic-coin-framework/api/context", () => ({
  buildContext: () => ({
    config: async () => ({
      status: { type: "active" },
      zaino: { url: "https://zaino.test.invalid" },
      explorer: { url: "https://explorer.test.invalid" },
    }),
    logger: () => {},
  }),
}));

const engine = {
  buildTransaction: jest.fn(),
  buildIronwoodTransaction: jest.fn(),
  finalizeTransaction: jest.fn(),
  broadcastTransaction: jest.fn(),
};
jest.mock("@ledgerhq/coin-zcash/network/ZCash", () => ({ createZCashClient: () => engine }));

const T1 = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
const T2 = "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F";
const U =
  "u1u2h4ce7e2cn3z4nzur95muq2dl4da9x8h8kdp2l80gm9nl9raj8zzpx79ycjnfvar4v5exea5pqr5y9qsnlp0cdunwf9yjjx5c4q7ar9";
const XPUB =
  "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw";
const UFVK = "uview1testkey";
const zec = cryptoFactory("zcash" as never);
const addresses = [
  { address: T1, account: 0, index: 0 },
  { address: T2, account: 1, index: 4 },
];

const note = (amount: number, i: number) => ({
  amount: new BigNumber(amount),
  transfer_type: "incoming",
  memo: "",
  nullifier: i.toString(16).padStart(2, "0").repeat(32),
  rho: "ee".repeat(32),
  rseed: "ff".repeat(32),
  cmx: "11".repeat(32),
  position: String(i),
  recipient: "22".repeat(43),
  isSpent: false,
});

function account(): ZcashAccount {
  return {
    type: "Account",
    id: "js:2:zcash:xpubPOC:",
    xpub: XPUB,
    freshAddress: T1,
    freshAddressPath: "44'/133'/0'/0/0",
    currency: { id: "zcash", family: "zcash", units: [{ code: "ZEC", magnitude: 8 }] },
    blockHeight: 3_700_000,
    balance: new BigNumber(200_000),
    spendableBalance: new BigNumber(200_000),
    pendingOperations: [],
    bitcoinResources: {
      utxos: [
        {
          hash: "a1".repeat(32),
          outputIndex: 0,
          address: T1,
          value: new BigNumber(60_000),
          blockHeight: 1,
          rbf: false,
          isChange: false,
        },
        {
          hash: "a2".repeat(32),
          outputIndex: 1,
          address: T2,
          value: new BigNumber(25_000),
          blockHeight: 1,
          rbf: false,
          isChange: true,
        },
      ],
      walletAccount: {
        params: { index: 0 },
        xpub: {
          xpub: XPUB,
          crypto: {
            getPubkeyAt: (x: string, s: number, i: number) => zec.getPubkeyAt(x, s, i),
            toOutputScript: (a: string) => zec.toOutputScript(a),
          },
          getAccountAddresses: async (scope: number) => addresses.filter(a => a.account === scope),
          storage: { getUniquesAddresses: () => addresses },
        },
      },
    },
    privateInfo: {
      ufvk: UFVK,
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
            ironwood_outputs: [note(30_000, 100), note(20_000, 101), note(9_000, 102)],
          },
        },
      ],
    },
  } as unknown as ZcashAccount;
}

const built = (v: number) => ({
  pcztHex: "50435a54" + "0" + v,
  pcztTransaction: { global: { txVersion: v } },
  feeZat: "0",
  anchorHeight: 1,
  nActionsOrchard: 0,
  nTransparentInputs: 0,
  nTransparentOutputs: 0,
});

beforeEach(() => {
  // The legacy signing reserves the notes it spends, in a store that outlives a test.
  _resetReservationsForTest();
  jest.clearAllMocks();
  // The builder echoes the fee it was given, as the native one does.
  engine.buildTransaction.mockImplementation(async (a: { feeZat: string }) => ({
    ...built(5),
    feeZat: a.feeZat,
  }));
  engine.buildIronwoodTransaction.mockImplementation(async (a: { feeZat: string }) => ({
    ...built(6),
    feeZat: a.feeZat,
  }));
  engine.finalizeTransaction.mockResolvedValue({ txid: "dd".repeat(32), txHex: "05ee" });
  (getCoinModuleApi as jest.Mock).mockResolvedValue(withDefaults(createApi("zcash")));
  (getBridgeApi as jest.Mock).mockResolvedValue(zcashBridge());
});

const noSigs = async () => ({ orchard: [], transparentInputSigs: [], ironwood: [] });

/** The arguments of the one build call, without the account key (compared separately). */
function lastBuild() {
  const calls = [
    ...engine.buildTransaction.mock.calls.map(c => ["v5", c[0]]),
    ...engine.buildIronwoodTransaction.mock.calls.map(c => ["v6", c[0]]),
  ];
  expect(calls).toHaveLength(1);
  const [builder, { ufvk, transparentAccountPubkey, requestId: _r, ...args }] = calls[0];
  return { builder, args, ufvk, transparentAccountPubkey };
}

describe.each([
  ["transparent", T2],
  ["transparent-to-shielded", U],
  ["shielded-to-transparent", T2],
  ["shielded", U],
] as [ZcashTransferType, string][])("generic flow on Zcash, %s", (transferType, recipient) => {
  it.each([
    ["a payment", 20_000, false],
    ["send-max", 0, true],
  ] as [string, number, boolean][])(
    "%s: prices, crafts and records the send like the bridge",
    async (_l, amount, useAllAmount) => {
      const acc = account();
      const base = {
        family: "zcash",
        transferType,
        recipient,
        amount: new BigNumber(amount),
        useAllAmount,
      };

      // Generic path.
      const prepared = await genericPrepareTransaction("zcash", "local")(acc, {
        ...base,
        mode: "send",
      } as never);
      const events = await lastValueFrom(
        genericSignOperation(
          "zcash",
          "local",
        )(((_d: string, fn: (s: unknown) => unknown) =>
          fn({
            getAddress: async () => ({ publicKey: "02" + "ab".repeat(32) }),
            signTransaction: (_p: string, unsigned: string) =>
              signCraftedTransaction({ signPcztTransaction: noSigs } as never, unsigned),
          })) as never)({ account: acc, transaction: prepared as never, deviceId: "" }).pipe(
          toArray(),
        ),
      );
      const generic = lastBuild();
      const pending = (
        events[2] as {
          signedOperation: { operation: { value: BigNumber; extra: Record<string, unknown> } };
        }
      ).signedOperation.operation;
      engine.buildTransaction.mockClear();
      engine.buildIronwoodTransaction.mockClear();

      // Legacy path, same account.
      const legacyTx = await buildPrepareTransaction(context as never)(acc, base as Transaction);
      const legacyEvents = await lastValueFrom(
        buildSignOperation(
          ((_d: string, fn: (s: unknown) => unknown) =>
            fn({ signPcztTransaction: noSigs })) as never,
          context as never,
        )({
          account: acc,
          transaction: legacyTx,
          deviceId: "",
        }).pipe(toArray()),
      );
      const legacy = lastBuild();
      const legacyOp = (
        legacyEvents[2] as {
          signedOperation: { operation: { value: BigNumber; extra: Record<string, unknown> } };
        }
      ).signedOperation.operation;

      // Pricing.
      expect(prepared.fees?.toFixed()).toBe(legacyTx.zcashFee?.toFixed());
      expect(prepared.amount.toFixed()).toBe(legacyTx.amount.toFixed());
      // Crafting: the same plan reaches the same builder.
      expect(generic.builder).toBe(legacy.builder);
      expect(generic.args).toEqual(legacy.args);
      expect(generic.ufvk).toBe(transferType === "transparent" ? undefined : UFVK);
      // Pending row: same value and the same record of what was spent.
      expect(pending.value.toFixed()).toBe(legacyOp.value.toFixed());
      for (const key of [
        "zcashShielded",
        "zcashPrivate",
        "shieldedNullifiers",
        "inputs",
        "inputRefs",
      ]) {
        expect({ key, value: pending.extra[key] }).toEqual({ key, value: legacyOp.extra[key] });
      }
      // And the next send sees it as spent.
      const after = { ...acc, pendingOperations: [pending] } as unknown as ZcashAccount;
      if (transferType === "transparent" || transferType === "transparent-to-shielded") {
        expect(pendingSpentOutpoints(after).size).toBeGreaterThan(0);
      } else {
        expect(getReservedNullifiers(after).size).toBeGreaterThan(0);
      }
    },
  );
});

describe("generic status and memo on Zcash", () => {
  const status = (acc: ZcashAccount, tx: Transaction) =>
    import("@ledgerhq/coin-zcash/bridge/getTransactionStatus").then(m =>
      m.buildGetTransactionStatus(context as never)(acc, tx),
    );
  const named = (errors: Record<string, Error>) =>
    Object.fromEntries(Object.entries(errors).map(([k, e]) => [k, `${e.name}: ${e.message}`]));

  it.each([
    ["shielded", U, 20_000, "thanks"],
    ["shielded", U, 20_000, "x".repeat(600)],
    ["shielded", U, 10_000_000, undefined],
    ["transparent", T2, 30, undefined],
    ["transparent-to-shielded", U, 20_000, "for you"],
    ["shielded-to-transparent", "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7G", 20_000, undefined],
  ] as [ZcashTransferType, string, number, string | undefined][])(
    "%s to %s, %i, memo %s: the generic status reports what the bridge reports",
    async (transferType, recipient, amount, memo) => {
      const acc = account();
      const base = {
        family: "zcash",
        transferType,
        recipient,
        amount: new BigNumber(amount),
        useAllAmount: false,
      };
      const generic = await genericPrepareTransaction("zcash", "local")(acc, {
        ...base,
        mode: "send",
        ...applyMemoToTransaction("zcash", memo),
      } as never);
      const genericStatus = await genericGetTransactionStatus("zcash", "local")(
        acc,
        generic as never,
      );

      const legacyTx = await buildPrepareTransaction(context as never)(acc, {
        ...base,
        ...(memo !== undefined && { memo }),
      } as Transaction);
      const legacyStatus = await status(acc, legacyTx);

      expect(named(genericStatus.errors)).toEqual(named(legacyStatus.errors));
      expect(genericStatus.estimatedFees.toFixed()).toBe(legacyStatus.estimatedFees.toFixed());
      expect(genericStatus.totalSpent.toFixed()).toBe(legacyStatus.totalSpent.toFixed());
    },
  );

  it("carries the memo from the send flow to the native builder, as the bridge does", async () => {
    const acc = account();
    const base = {
      family: "zcash",
      transferType: "shielded",
      recipient: U,
      amount: new BigNumber(20_000),
      useAllAmount: false,
    };
    const generic = await genericPrepareTransaction("zcash", "local")(acc, {
      ...base,
      mode: "send",
      ...applyMemoToTransaction("zcash", "thanks"),
    } as never);
    await lastValueFrom(
      genericSignOperation(
        "zcash",
        "local",
      )(((_d: string, fn: (s: unknown) => unknown) =>
        fn({
          getAddress: async () => ({ publicKey: "02" + "ab".repeat(32) }),
          signTransaction: (_p: string, unsigned: string) =>
            signCraftedTransaction({ signPcztTransaction: noSigs } as never, unsigned),
        })) as never)({ account: acc, transaction: generic as never, deviceId: "" }).pipe(
        toArray(),
      ),
    );
    expect(lastBuild().args.outputs).toEqual([{ address: U, valueZat: "20000", memo: "thanks" }]);
  });
});
