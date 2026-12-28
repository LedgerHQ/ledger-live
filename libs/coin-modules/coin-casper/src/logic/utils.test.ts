import { PublicKey, Transaction } from "casper-js-sdk";
import { TEST_ADDRESSES } from "../__tests__/fixtures/addresses.fixture";
import { createMockSignedTransaction } from "../__tests__/fixtures/transaction.fixture";
import type { CasperMemo } from "../types";
import { combine } from "./combine";
import {
  addressFromDeviceResponse,
  getSigningPayload,
  getTransferIdFromMemo,
  methodToString,
  tagSignature,
  toSafeNumber,
} from "./utils";

describe("Casper utils", () => {
  describe("methodToString", () => {
    test("should return 'Token transfer' for method 0", () => {
      expect(methodToString(0)).toBe("Token transfer");
    });

    test("should return 'Unknown' for other methods", () => {
      expect(methodToString(1)).toBe("Unknown");
      expect(methodToString(999)).toBe("Unknown");
    });
  });

  describe("toSafeNumber", () => {
    test("should convert a bigint within the safe integer range", () => {
      expect(toSafeNumber(999_000_000n)).toBe(999_000_000);
    });

    test("should accept the exact safe integer bounds", () => {
      expect(toSafeNumber(BigInt(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER);
      expect(toSafeNumber(BigInt(Number.MIN_SAFE_INTEGER))).toBe(Number.MIN_SAFE_INTEGER);
    });

    test("should throw for a value above the safe integer range", () => {
      expect(() => toSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n)).toThrow(RangeError);
    });

    test("should throw for a value below the safe integer range", () => {
      expect(() => toSafeNumber(BigInt(Number.MIN_SAFE_INTEGER) - 1n)).toThrow(RangeError);
    });
  });

  describe("getTransferIdFromMemo", () => {
    it.each([
      ["undefined memo", undefined, undefined],
      ["MemoNotSupported", { type: "none" } as CasperMemo, undefined],
      [
        "StringMemo<'transferId'>",
        { type: "string", kind: "transferId", value: "12345" } as CasperMemo,
        "12345",
      ],
    ])("returns correct transferId for %s", (_desc, memo, expected) => {
      expect(getTransferIdFromMemo(memo)).toBe(expected);
    });
  });
});

const response = (Address = "") => ({
  publicKey: Buffer.from(TEST_ADDRESSES.SECP256K1.slice(2), "hex"),
  Address,
});

describe("addressFromDeviceResponse", () => {
  it("lowercases the address the device supplies", () => {
    expect(addressFromDeviceResponse(response(TEST_ADDRESSES.SECP256K1.toUpperCase()))).toBe(
      TEST_ADDRESSES.SECP256K1,
    );
  });

  it("tags the public key with secp256k1 when the device supplies no address", () => {
    expect(addressFromDeviceResponse(response())).toBe(TEST_ADDRESSES.SECP256K1);
  });

  it("returns a value casper-js-sdk parses as a public key on both branches", () => {
    expect(() => PublicKey.fromHex(addressFromDeviceResponse(response()))).not.toThrow();
    expect(() =>
      PublicKey.fromHex(addressFromDeviceResponse(response(TEST_ADDRESSES.SECP256K1))),
    ).not.toThrow();
  });
});

describe("tagSignature", () => {
  it("prepends the secp256k1 tag byte", () => {
    const signatureRS = Buffer.alloc(64, 0xab);

    const tagged = tagSignature(signatureRS);

    expect(tagged).toHaveLength(130);
    expect(tagged).toBe(`02${signatureRS.toString("hex")}`);
  });

  it("turns a device signature into one combine accepts with the tagged public key", () => {
    const { unsignedTx, untaggedSignature, taggedSignature, publicKey } =
      createMockSignedTransaction();

    const signature = tagSignature(Buffer.from(untaggedSignature, "hex"));

    expect(signature).toBe(taggedSignature);
    expect(() => Transaction.fromJSON(combine(unsignedTx, [signature], publicKey))).not.toThrow();
  });
});

describe("getSigningPayload", () => {
  it("returns the bytes of the crafted transaction, not the JSON string", () => {
    const { unsignedTx } = createMockSignedTransaction();

    expect(getSigningPayload(unsignedTx)).toEqual(
      Buffer.from(Transaction.fromJSON(unsignedTx).toBytes()),
    );
  });
});
