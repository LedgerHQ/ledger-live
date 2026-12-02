/**
 * Intent payload: the intent payload a consumer builds from the account carries what
 * the transfer type needs and nothing more.
 */
import BigNumber from "bignumber.js";
import { buildZcashIntentData } from "../../bridge/intentData";
import { getWalletAccount } from "../../bridge/getWalletAccount";
import { reserveNotes, _resetReservationsForTest } from "../../bridge/note-reservation";
import { accountPubkeyFromXpub } from "../../logic/utils/transparentKeys";
import { ZcashUtxoNotInAccount } from "../../types/errors";
import type { Transaction, ZcashAccount, ZcashTransferType } from "../../types/bridge";

jest.mock("../../bridge/getWalletAccount");

const T1 = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
const T2 = "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F";
const XPUB =
  "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw";
const UFVK = "uview1secret";

let known = [
  { address: T1, account: 0, index: 0 },
  { address: T2, account: 1, index: 7 },
];
(getWalletAccount as jest.Mock).mockImplementation(() => ({
  params: { index: 3 },
  xpub: { storage: { getUniquesAddresses: () => known } },
}));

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

const account = (blockHeight?: number) =>
  ({
    id: "js:2:zcash:xpub6D:",
    xpub: XPUB,
    currency: { id: "zcash" },
    ...(blockHeight !== undefined && { blockHeight }),
    bitcoinResources: {
      utxos: [T1, T2].map((address, outputIndex) => ({
        hash: "ab".repeat(32),
        outputIndex,
        address,
        value: new BigNumber(10_000 * (outputIndex + 1)),
        blockHeight: 1,
        rbf: false,
        isChange: false,
      })),
    },
    privateInfo: {
      ufvk: UFVK,
      lastProcessedBlock: 3_700_000,
      transactions: [
        {
          id: "t",
          hex: "00",
          blockHeight: 3_000_000,
          blockHash: "cc".repeat(32),
          timestamp: 1,
          fee: new BigNumber(0),
          decryptedData: {
            orchard_outputs: [],
            sapling_outputs: [],
            ironwood_outputs: [note(30_000, 100), note(20_000, 101)],
          },
        },
      ],
    },
  }) as unknown as ZcashAccount;

const tx = (transferType: ZcashTransferType) => ({ family: "zcash", transferType }) as Transaction;

beforeEach(() => {
  _resetReservationsForTest();
  known = [
    { address: T1, account: 0, index: 0 },
    { address: T2, account: 1, index: 7 },
  ];
});

describe("buildZcashIntentData", () => {
  it.each([
    ["transparent", { utxos: true, notes: false, ufvk: false }],
    ["transparent-to-shielded", { utxos: true, notes: false, ufvk: true }],
    ["shielded-to-transparent", { utxos: false, notes: true, ufvk: true }],
    ["shielded", { utxos: false, notes: true, ufvk: true }],
  ] as const)("%s carries only what the send needs", (transferType, needs) => {
    const data = buildZcashIntentData(account(3_700_000), tx(transferType));
    expect({
      utxos: data.utxos !== undefined,
      notes: data.notes !== undefined,
      ufvk: data.ufvk !== undefined,
      transparentAccountPubkey: data.transparentAccountPubkey !== undefined,
    }).toEqual({ ...needs, transparentAccountPubkey: needs.utxos });
    expect(data).toMatchObject({
      type: "zcash",
      transferType,
      accountIndex: 3,
      syncedHeight: 3_700_000,
    });
  });

  it("gives each UTXO the derivation of the address it pays, and the account pubkey of the xpub", () => {
    const data = buildZcashIntentData(account(1), tx("transparent"));
    expect(data.utxos).toEqual([
      // Largest first: the bridge bounds the set to the device ceiling that way.
      {
        hash: "ab".repeat(32),
        outputIndex: 1,
        value: 20_000n,
        address: T2,
        derivationScope: 1,
        addressIndex: 7,
      },
      {
        hash: "ab".repeat(32),
        outputIndex: 0,
        value: 10_000n,
        address: T1,
        derivationScope: 0,
        addressIndex: 0,
      },
    ]);
    expect(data.transparentAccountPubkey).toBe(accountPubkeyFromXpub(XPUB));
  });

  it("refuses a UTXO paying an address the account does not know, as the bridge does", () => {
    known = [{ address: T1, account: 0, index: 0 }];
    expect(() => buildZcashIntentData(account(1), tx("transparent"))).toThrow(
      ZcashUtxoNotInAccount,
    );
  });

  it("leaves out the notes an in-flight send reserved", () => {
    reserveNotes("js:2:zcash:xpub6D:", "inflight", ["64".repeat(32)]);
    const data = buildZcashIntentData(account(1), tx("shielded"));
    expect(data.notes?.map(n => n.position)).toEqual(["101"]);
  });

  it("prices an account not synced yet at height 0, as the bridge does", () => {
    expect(buildZcashIntentData(account(), tx("shielded")).syncedHeight).toBe(0);
  });
});
