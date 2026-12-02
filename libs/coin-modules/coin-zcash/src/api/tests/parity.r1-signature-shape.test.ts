/**
 * Signature shape parity: the generic framework signs with `signer.signTransaction(path, unsigned)`,
 * which returns one string, then calls `combine(context, unsigned, [thatString])`. The
 * Zcash device takes a parsed PCZT and returns three signature lists. This checks the
 * envelope and the signer adapter carry everything through, and that the finalize call
 * is the one the bridge makes for the same device answer.
 */
import type { PcztTransaction } from "@ledgerhq/live-signer-zcash";
import { createApi } from "../index";
import { finalizePczt as legacyCombine } from "../../logic/combine";
import { getZCashClient } from "../../logic/utils/engineClient";
import {
  decodeCraftedTransaction,
  encodeCraftedTransaction,
} from "../../logic/utils/craftedTransaction";
import { signCraftedTransaction } from "../../bridge/signCraftedTransaction";
import { testContext } from "../../test/coinConfig";

jest.mock("../../logic/utils/engineClient");
jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

const finalizeTransaction = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  finalizeTransaction.mockResolvedValue({ txid: "dd".repeat(32), txHex: "05ee" });
  (getZCashClient as jest.Mock).mockResolvedValue({ finalizeTransaction });
});

const bytes = (byte: number, n: number) => new Uint8Array(n).fill(byte);

// The shape matters, not the values: bigint and Uint8Array at several depths.
const pcztTransaction = {
  global: {
    txVersion: 5,
    consensusBranchId: 0x4dec4df0,
    expiryHeight: 3_600_070,
    fallbackLockTime: null,
  },
  transparentInputs: [
    { prevoutTxid: bytes(0xab, 32), prevoutIndex: 1, value: 150_000n, sequence: null },
  ],
  transparentOutputs: [
    {
      value: 100_000n,
      scriptPubkey: bytes(0x76, 25),
      derivation: null,
      userAddressReceivers: null,
    },
  ],
  orchardBundle: {
    valueBalance: -50_000n,
    anchor: bytes(0x11, 32),
    actions: [{ cvNet: bytes(0x22, 32), nullifier: bytes(0x33, 32), rk: bytes(0x44, 32) }],
  },
} as unknown as PcztTransaction;

const pczt = "50435a54" + "00".repeat(40);

describe("crafted transaction envelope", () => {
  it("round-trips the parsed PCZT exactly, bigint and bytes included", () => {
    const decoded = decodeCraftedTransaction(encodeCraftedTransaction({ pczt, pcztTransaction }));
    expect(decoded.pczt).toBe(pczt);
    expect(decoded.pcztTransaction).toEqual(pcztTransaction);
  });

  it("refuses a bare PCZT hex", () => {
    expect(() => decodeCraftedTransaction(pczt)).toThrow("not a crafted Zcash transaction");
  });
});

describe("generic sign sequence", () => {
  it.each([
    ["Orchard + transparent", 0],
    ["with Ironwood", 1],
  ])("ends in the bridge's finalize call (%s)", async (_label, ironwoodCount) => {
    const device = {
      orchard: [{ spendAuthSig: bytes(0xa1, 64) }, { spendAuthSig: bytes(0xa2, 64) }],
      transparentInputSigs: [bytes(0x30, 71)],
      ironwood: Array.from({ length: ironwoodCount }, () => ({ spendAuthSig: bytes(0xf1, 64) })),
    };
    const signPcztTransaction = jest.fn().mockResolvedValue(device);
    const unsigned = encodeCraftedTransaction({ pczt, pcztTransaction });

    // What genericSignOperation does: one signer call, one string, wrapped in an array.
    const txnSig = await signCraftedTransaction({ signPcztTransaction }, unsigned);
    const signed = await createApi("zcash").combine(testContext, unsigned, [txnSig]);

    // What the bridge does with the same device answer (bridge/signOperation.ts).
    const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
    const ironwoodSignatures = device.ironwood.map(a => hex(a.spendAuthSig));
    const legacy = await legacyCombine(testContext, "zcash", {
      pczt,
      orchardSignatures: device.orchard.map(a => hex(a.spendAuthSig)),
      transparentSignatures: device.transparentInputSigs.map(hex),
      ...(ironwoodSignatures.length > 0 ? { ironwoodSignatures } : {}),
    });

    expect(signPcztTransaction).toHaveBeenCalledWith(pcztTransaction);
    expect(signed).toBe(legacy.txHex);
    expect(finalizeTransaction.mock.calls[0]).toEqual(finalizeTransaction.mock.calls[1]);
  });
});
