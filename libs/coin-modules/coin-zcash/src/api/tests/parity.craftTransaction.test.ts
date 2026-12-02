/**
 * Parity: `api.craftTransaction` against the bridge's signOperation, which is
 * where the legacy flow crafts. Both reach the same native builder entry points
 * (`craftTransaction` / `craftIronwoodTransaction`), mocked here so the exact plan
 * each path builds is compared. The legacy path runs `prepareTransaction` first,
 * as the send flow does; the api receives the account's inputs in the intent data.
 */
import BigNumber from "bignumber.js";
import { lastValueFrom, toArray } from "rxjs";
import cryptoFactory from "@ledgerhq/wallet-btc/crypto/factory";
import { createApi } from "../index";
import { buildPrepareTransaction } from "../../bridge/prepareTransaction";
import { buildSignOperation } from "../../bridge/signOperation";
import { _resetReservationsForTest } from "../../bridge/note-reservation";
import { buildZcashIntentData } from "../../bridge/intentData";
import { getWalletAccount } from "../../bridge/getWalletAccount";
import { buildIronwoodPczt, buildPczt } from "../../logic/utils/buildPczt";
import { finalizePczt } from "../../logic/combine";
import { decodeCraftedTransaction } from "../../logic/utils/craftedTransaction";
import { accountPubkeyFromXpub } from "../../logic/utils/transparentKeys";
import { testContext } from "../../test/coinConfig";
import type {
  BitcoinOutput,
  Transaction,
  ZcashAccount,
  ZcashTransferType,
} from "../../types/bridge";

jest.mock("../../logic/utils/buildPczt");
jest.mock("../../logic/combine");
jest.mock("../../logic/utils/engineClient");
jest.mock("../../bridge/getWalletAccount");

const mockCraft = buildPczt as jest.MockedFunction<typeof buildPczt>;
const mockCraftIronwood = buildIronwoodPczt as jest.MockedFunction<typeof buildIronwoodPczt>;

const T_ADDRESS = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
const T_ADDRESS_2 = "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F";
const U_ADDRESS =
  "u1u2h4ce7e2cn3z4nzur95muq2dl4da9x8h8kdp2l80gm9nl9raj8zzpx79ycjnfvar4v5exea5pqr5y9qsnlp0cdunwf9yjjx5c4q7ar9";
const XPUB =
  "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw";
const UFVK = "uview1testkey";

const zec = cryptoFactory("zcash" as never);
const addresses = [
  { address: T_ADDRESS, account: 0, index: 0 },
  { address: T_ADDRESS_2, account: 1, index: 4 },
];
(getWalletAccount as jest.Mock).mockReturnValue({
  params: { index: 0 },
  xpub: {
    xpub: XPUB,
    crypto: {
      // The real wallet-btc derivation, so the api's own derivation is checked against it.
      getPubkeyAt: (x: string, scope: number, index: number) => zec.getPubkeyAt(x, scope, index),
      toOutputScript: (address: string) => zec.toOutputScript(address),
    },
    getAccountAddresses: async (scope: number) => addresses.filter(a => a.account === scope),
    storage: { getUniquesAddresses: () => addresses },
  },
});

const built = (version: number) => ({
  pcztHex: "50435a54" + "0" + version,
  pcztTransaction: { global: { txVersion: version } },
  feeZat: "0",
  anchorHeight: 3_699_990,
  nActionsOrchard: 0,
  nTransparentInputs: 0,
  nTransparentOutputs: 0,
});

beforeEach(() => {
  _resetReservationsForTest();
  mockCraft.mockReset().mockResolvedValue(built(5) as never);
  mockCraftIronwood.mockReset().mockResolvedValue(built(6) as never);
  (finalizePczt as jest.Mock).mockResolvedValue({ txid: "aa".repeat(32), txHex: "05" });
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
const utxo = (value: number, outputIndex: number, address: string): BitcoinOutput => ({
  hash: (outputIndex + 0xa0).toString(16).repeat(32),
  outputIndex,
  blockHeight: 3_425_800,
  address,
  value: new BigNumber(value),
  rbf: false,
  isChange: false,
});

function account(ufvk: string | null): ZcashAccount {
  return {
    type: "Account",
    id: "js:2:zcash:xpub6D:",
    xpub: XPUB,
    freshAddress: T_ADDRESS,
    currency: { id: "zcash", name: "Zcash" },
    blockHeight: 3_700_000,
    pendingOperations: [],
    bitcoinResources: { utxos: [utxo(60_000, 0, T_ADDRESS), utxo(25_000, 1, T_ADDRESS_2)] },
    privateInfo: {
      ufvk,
      lastProcessedBlock: 3_700_000,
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
            ironwood_outputs: [30_000, 20_000, 9_000].map((a, i) => note(a, i + 100)),
          },
        },
      ],
    },
  } as unknown as ZcashAccount;
}

const recipientOf = (t: ZcashTransferType) =>
  t === "transparent" || t === "shielded-to-transparent" ? T_ADDRESS_2 : U_ADDRESS;

/** The plans sent to the builders, without the account key (compared separately). */
const craftArgs = () =>
  [...mockCraft.mock.calls, ...mockCraftIronwood.mock.calls].map(c => {
    const { ufvk: _u, transparentAccountPubkey: _t, ...plan } = c[2] as Record<string, unknown>;
    return { builder: mockCraft.mock.calls.includes(c as never) ? "v5" : "v6", plan };
  });
const accountKeys = () =>
  [...mockCraft.mock.calls, ...mockCraftIronwood.mock.calls].map(c => {
    const plan = c[2] as Record<string, unknown>;
    return { ufvk: plan.ufvk, transparentAccountPubkey: plan.transparentAccountPubkey };
  });

describe.each([
  ["transparent", UFVK],
  ["transparent", null],
  ["transparent-to-shielded", UFVK],
  ["shielded-to-transparent", UFVK],
  ["shielded", UFVK],
] as [ZcashTransferType, string | null][])(
  "craftTransaction, %s (UFVK %s)",
  (transferType, ufvk) => {
    it.each([
      ["a payment", 20_000, false, undefined],
      ["send-max", 0, true, undefined],
      ["a payment with a memo", 20_000, false, "thanks"],
    ] as [string, number, boolean, string | undefined][])(
      "builds the bridge's plan for %s",
      async (_label, amount, useAllAmount, memo) => {
        const shielded = transferType !== "transparent";
        if (memo && !shielded) return;
        const acc = account(ufvk);
        const tx = {
          family: "zcash",
          transferType,
          recipient: recipientOf(transferType),
          amount: new BigNumber(amount),
          useAllAmount,
          ...(memo && { memo }),
        } as Transaction;

        const prepared = await buildPrepareTransaction(testContext)(acc, tx);
        // Before the legacy signing, which reserves the notes it spends.
        const data = buildZcashIntentData(acc, tx);
        const signer = {
          signPcztTransaction: async () => ({
            orchard: [],
            transparentInputSigs: [],
            ironwood: [],
          }),
        };
        await lastValueFrom(
          buildSignOperation(
            (_d, fn) => fn(signer as never),
            testContext,
          )({
            account: acc,
            transaction: prepared,
            deviceId: "",
          }).pipe(toArray()),
        );
        const legacy = craftArgs();
        mockCraft.mockClear();
        mockCraftIronwood.mockClear();

        const crafted = await createApi("zcash").craftTransaction(
          testContext,
          {
            intentType: "transaction",
            type: "send",
            sender: T_ADDRESS,
            recipient: tx.recipient,
            amount: BigInt(amount),
            useAllAmount,
            asset: { type: "native" },
            ...(memo && { memo: { type: "string", kind: "text", value: memo } }),
            data,
          } as never,
          { customFees: { value: BigInt(prepared.zcashFee!.toFixed(0)) } },
        );

        expect(legacy).toHaveLength(1);
        expect(craftArgs()).toEqual(legacy);
        // The UFVK reaches the builder only for an Ironwood bundle; a t→t send uses the account pubkey.
        const [keys] = accountKeys();
        if (transferType === "transparent") {
          expect(keys).toEqual({
            ufvk: undefined,
            transparentAccountPubkey: accountPubkeyFromXpub(XPUB),
          });
        } else {
          expect(keys).toEqual({ ufvk, transparentAccountPubkey: undefined });
        }
        expect(decodeCraftedTransaction(crafted.transaction).pczt).toBe(
          legacy[0].builder === "v5" ? built(5).pcztHex : built(6).pcztHex,
        );
      },
    );
  },
);

describe("craftTransaction refusals", () => {
  const tx = {
    family: "zcash",
    transferType: "shielded",
    recipient: U_ADDRESS,
    amount: new BigNumber(20_000),
    useAllAmount: false,
  } as Transaction;
  const intent = async (acc: ZcashAccount, amount = 20_000n) =>
    ({
      intentType: "transaction",
      type: "send",
      sender: T_ADDRESS,
      recipient: U_ADDRESS,
      amount,
      asset: { type: "native" },
      data: buildZcashIntentData(acc, tx),
    }) as never;

  it("refuses a fee other than the ZIP-317 fee, which the builder would reject", async () => {
    await expect(
      createApi("zcash").craftTransaction(testContext, await intent(account(UFVK)), {
        customFees: { value: 1n },
      }),
    ).rejects.toThrow("the fee must be the ZIP-317 fee");
  });

  it("refuses an unaffordable send, as the bridge's status does", async () => {
    await expect(
      createApi("zcash").craftTransaction(testContext, await intent(account(UFVK), 10_000_000n)),
    ).rejects.toThrow("NotEnoughBalance");
  });

  it("refuses a shielded send without the UFVK, as the bridge does", async () => {
    await expect(
      createApi("zcash").craftTransaction(testContext, await intent(account(null))),
    ).rejects.toThrow(/viewing key|ZcashShieldedKeyMissing/i);
  });
});
