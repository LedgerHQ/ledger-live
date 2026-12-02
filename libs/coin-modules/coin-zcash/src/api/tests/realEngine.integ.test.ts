/**
 * End-to-end verification against the real native engine (@ledgerhq/zcash-utils), with its
 * device-free test signer standing in for the Ledger app. Builds a t→t PCZT on
 * mainnet parameters (the chain tip comes from the configured Zaino), signs it
 * through the generic-signer adapter, finalizes it through the api `combine`, and
 * reads the outpoints back from the signed bytes. Nothing is broadcast: the spent
 * UTXO is made up, which the builder does not check.
 */
import { generateMnemonic } from "bip39";
import { orchardAddressFromUfvk, testDeriveKeys, testSignPczt } from "@ledgerhq/zcash-utils";
import bs58 from "bs58";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { hmac } from "@noble/hashes/hmac";
import { ripemd160 } from "@noble/hashes/legacy";
import { sha256, sha512 } from "@noble/hashes/sha2";
import type { ZcashContext } from "../../config";
import { zcashDefaults } from "../../config";
import { ZCASH_ESTIMATION_RECIPIENT } from "../../constants";
import {
  decodeCraftedTransaction,
  encodeCraftedTransaction,
} from "../../logic/utils/craftedTransaction";
import { finalizePczt as legacyCombine } from "../../logic/combine";
import { buildIronwoodPczt, buildPczt } from "../../logic/utils/buildPczt";
import { transparentOutpoints } from "../../logic/utils/transparentInputs";
import { accountPubkeyFromXpub } from "../../logic/utils/transparentKeys";
import { transparentPubkeyAt } from "../../logic/utils/transparentKeys";
import { signCraftedTransaction } from "../../bridge/signCraftedTransaction";
import { createApi } from "../index";

jest.setTimeout(120_000);

// A fresh seed per run, as the Zcash coin-tester does: every key is derived from it at run time,
// and the spent UTXO is made up, so nothing needs a fixed one.
const MNEMONIC = generateMnemonic(256);

const context: ZcashContext = {
  config: async () => zcashDefaults.zcash as never,
  logger: () => {},
};

/** BIP32 CKDpub from the account level (`m/44'/133'/0'`) to `<scope>/<index>`. */
function childPubkey(accountPubkey: string, scope: number, index: number): Uint8Array {
  let chainCode = Buffer.from(accountPubkey.slice(0, 64), "hex");
  let pubkey = Uint8Array.from(Buffer.from(accountPubkey.slice(64), "hex"));
  for (const i of [scope, index]) {
    const data = new Uint8Array(37);
    data.set(pubkey, 0);
    new DataView(data.buffer).setUint32(33, i, false);
    const digest = hmac(sha512, chainCode, data);
    const tweak = secp256k1.Point.BASE.multiply(
      BigInt("0x" + Buffer.from(digest.slice(0, 32)).toString("hex")),
    );
    pubkey = secp256k1.Point.fromHex(Buffer.from(pubkey).toString("hex")).add(tweak).toBytes(true);
    chainCode = Buffer.from(digest.slice(32));
  }
  return pubkey;
}

describe("api on the real engine (t→t, V5)", () => {
  const { ufvk, xpub } = testDeriveKeys(MNEMONIC, 0, "mainnet");
  const pubkey = childPubkey(accountPubkeyFromXpub(xpub), 0, 0);
  const script = "76a914" + Buffer.from(ripemd160(sha256(pubkey))).toString("hex") + "88ac";
  const prevoutDisplay = "c0ffee".padEnd(64, "0").slice(0, 62) + "42";
  const prevoutInternal = Buffer.from(prevoutDisplay, "hex").reverse().toString("hex");

  let unsigned: string;
  let signature: string;

  it("crafts a PCZT whose envelope carries the parsed form the device needs", async () => {
    const built = await buildPczt(context, "zcash", {
      ufvk,
      accountIndex: 0,
      feeZat: "10000",
      spends: [],
      transparentInputs: [
        {
          txid: prevoutInternal,
          vout: 3,
          scriptPubKey: script,
          valueZat: "100000",
          pubkey: Buffer.from(pubkey).toString("hex"),
          derivationScope: 0,
          addressIndex: 0,
        },
      ],
      outputs: [{ address: ZCASH_ESTIMATION_RECIPIENT, valueZat: "50000" }],
    });
    unsigned = encodeCraftedTransaction({
      pczt: built.pcztHex,
      pcztTransaction: built.pcztTransaction,
    });

    const decoded = decodeCraftedTransaction(unsigned);
    expect(decoded.pczt).toBe(built.pcztHex);
    expect(decoded.pcztTransaction).toEqual(built.pcztTransaction);
  });

  it("signs through the generic-signer adapter with the test signer as the device", async () => {
    // The test signer needs the PCZT bytes; the envelope carries them next to the parsed form.
    const { pczt } = decodeCraftedTransaction(unsigned);
    const device = {
      signPcztTransaction: async () => {
        const sigs = await testSignPczt(MNEMONIC, 0, "mainnet", pczt);
        const bytes = (hex: string) => Uint8Array.from(Buffer.from(hex, "hex"));
        return {
          orchard: sigs.orchardSignatures.map(s => ({ spendAuthSig: bytes(s) })),
          ironwood: sigs.ironwoodSignatures.map(s => ({ spendAuthSig: bytes(s) })),
          transparentInputSigs: sigs.transparentSignatures.map(bytes),
        };
      },
    };
    signature = await signCraftedTransaction(device as never, unsigned);
    expect(signature.split(",")).toHaveLength(1);
    expect(signature.startsWith("transparent:30")).toBe(true);
  });

  it("finalizes to the same bytes as the bridge, and the guard reads the spent outpoint back", async () => {
    const signed = await createApi("zcash").combine(context, unsigned, [signature]);
    const legacy = await legacyCombine(context, "zcash", {
      pczt: decodeCraftedTransaction(unsigned).pczt,
      orchardSignatures: [],
      transparentSignatures: [signature.slice("transparent:".length)],
    });

    expect(signed).toBe(legacy.txHex);
    expect(signed.startsWith("050000800a27a726")).toBe(true);
    expect(transparentOutpoints(signed)).toEqual([{ hash: prevoutDisplay, outputIndex: 3 }]);
  });
});

describe("api on the real engine (t→z, V6 Ironwood)", () => {
  const { ufvk, xpub } = testDeriveKeys(MNEMONIC, 0, "mainnet");
  const pubkey = childPubkey(accountPubkeyFromXpub(xpub), 0, 0);
  const script = "76a914" + Buffer.from(ripemd160(sha256(pubkey))).toString("hex") + "88ac";
  const prevoutDisplay = "beef".padEnd(62, "0") + "07";

  it("builds, signs and finalizes a V6 transaction whose transparent outpoint the guard reads back", async () => {
    const built = await buildIronwoodPczt(context, "zcash", {
      ufvk,
      accountIndex: 0,
      feeZat: "15000",
      spends: [],
      transparentInputs: [
        {
          txid: Buffer.from(prevoutDisplay, "hex").reverse().toString("hex"),
          vout: 1,
          scriptPubKey: script,
          valueZat: "100000",
          pubkey: Buffer.from(pubkey).toString("hex"),
          derivationScope: 0,
          addressIndex: 0,
        },
      ],
      outputs: [{ address: orchardAddressFromUfvk(ufvk), valueZat: "85000" }],
    });
    const unsignedV6 = encodeCraftedTransaction({
      pczt: built.pcztHex,
      pcztTransaction: built.pcztTransaction,
    });
    const sigs = await testSignPczt(MNEMONIC, 0, "mainnet", built.pcztHex);
    const bytes = (hex: string) => Uint8Array.from(Buffer.from(hex, "hex"));
    const signatureV6 = await signCraftedTransaction(
      {
        signPcztTransaction: async () => ({
          orchard: sigs.orchardSignatures.map(s => ({ spendAuthSig: bytes(s) })),
          ironwood: sigs.ironwoodSignatures.map(s => ({ spendAuthSig: bytes(s) })),
          transparentInputSigs: sigs.transparentSignatures.map(bytes),
        }),
      } as never,
      unsignedV6,
    );

    const signed = await createApi("zcash").combine(context, unsignedV6, [signatureV6]);

    expect(signed.startsWith("0600008098b684d8")).toBe(true);
    expect(transparentOutpoints(signed)).toEqual([{ hash: prevoutDisplay, outputIndex: 1 }]);
  });
});

describe("api write path end to end on the real engine (estimateFees → craftTransaction → sign → combine)", () => {
  const { ufvk, xpub } = testDeriveKeys(MNEMONIC, 0, "mainnet");
  const pubkey = childPubkey(accountPubkeyFromXpub(xpub), 0, 0);
  // Zcash P2PKH: 2-byte version 0x1cb8, then hash160, Base58Check.
  const payload = Buffer.concat([
    Buffer.from([0x1c, 0xb8]),
    Buffer.from(ripemd160(sha256(pubkey))),
  ]);
  const address = bs58.encode(
    Buffer.concat([payload, Buffer.from(sha256(sha256(payload))).subarray(0, 4)]),
  );
  const api = createApi("zcash");

  it.each([
    ["transparent", ZCASH_ESTIMATION_RECIPIENT, "050000800a27a726"],
    ["transparent-to-shielded", orchardAddressFromUfvk(ufvk), "0600008098b684d8"],
  ] as const)(
    "%s: the API alone builds a valid signed transaction",
    async (transferType, recipient, header) => {
      const prevout = (transferType === "transparent" ? "aa" : "bb").repeat(31) + "01";
      const intent = {
        intentType: "transaction",
        type: "send",
        sender: address,
        recipient,
        amount: 40_000n,
        asset: { type: "native" },
        data: {
          type: "zcash",
          transferType,
          accountIndex: 0,
          // As buildZcashIntentData: the UFVK only for a send with an Ironwood bundle.
          ...(transferType === "transparent" ? {} : { ufvk }),
          transparentAccountPubkey: accountPubkeyFromXpub(xpub),
          utxos: [
            {
              hash: prevout,
              outputIndex: 2,
              value: 100_000n,
              address,
              derivationScope: 0,
              addressIndex: 0,
            },
          ],
        },
      } as never;

      // No syncedHeight: the marginal fee follows the explorer tip, as for an unsynced caller.
      const fees = await api.estimateFees(context, intent);
      const { transaction } = await api.craftTransaction(context, intent, { customFees: fees });
      const { pczt } = decodeCraftedTransaction(transaction);
      const sigs = await testSignPczt(MNEMONIC, 0, "mainnet", pczt);
      const bytes = (hex: string) => Uint8Array.from(Buffer.from(hex, "hex"));
      const signature = await signCraftedTransaction(
        {
          signPcztTransaction: async () => ({
            orchard: sigs.orchardSignatures.map(s => ({ spendAuthSig: bytes(s) })),
            ironwood: sigs.ironwoodSignatures.map(s => ({ spendAuthSig: bytes(s) })),
            transparentInputSigs: sigs.transparentSignatures.map(bytes),
          }),
        } as never,
        transaction,
      );
      const signed = await api.combine(context, transaction, [signature]);

      expect(fees.parameters?.sufficient).toBe(true);
      expect(signed.startsWith(header)).toBe(true);
      expect(transparentOutpoints(signed)).toEqual([{ hash: prevout, outputIndex: 2 }]);
    },
  );
});

describe("t→t: the account pubkey builds what the UFVK builds", () => {
  it("same inputs, same outputs and the same change address, without reading the UFVK", async () => {
    const { ufvk, xpub } = testDeriveKeys(MNEMONIC, 0, "mainnet");
    const accountPubkey = accountPubkeyFromXpub(xpub);
    const pubkey = Buffer.from(childPubkey(accountPubkey, 0, 0)).toString("hex");
    expect(transparentPubkeyAt(accountPubkey, 0, 0)).toBe(pubkey);
    const script =
      "76a914" +
      Buffer.from(ripemd160(sha256(Buffer.from(pubkey, "hex")))).toString("hex") +
      "88ac";
    const plan = {
      accountIndex: 0,
      feeZat: "2000",
      spends: [],
      transparentInputs: [
        {
          txid: "cd".repeat(32),
          vout: 0,
          scriptPubKey: script,
          valueZat: "100000",
          pubkey,
          derivationScope: 0,
          addressIndex: 0,
        },
      ],
      outputs: [{ address: ZCASH_ESTIMATION_RECIPIENT, valueZat: "40000" }],
    };

    const withUfvk = await buildPczt(context, "zcash", { ...plan, ufvk });
    const withPubkey = await buildPczt(context, "zcash", {
      ...plan,
      transparentAccountPubkey: accountPubkey,
    });

    const shape = (b: typeof withUfvk) => ({
      inputs: b.pcztTransaction.transparentInputs,
      outputs: b.pcztTransaction.transparentOutputs,
      fee: b.feeZat,
    });
    expect(shape(withPubkey)).toEqual(shape(withUfvk));
    expect(withPubkey.pcztTransaction.transparentOutputs).toHaveLength(2);
  });
});
