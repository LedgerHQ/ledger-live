import { AgentIntentSignatureFormatError } from "./errors";
import { toEvmIntentSignature, toSolanaIntentSignature } from "./signature";

const hexBytes = (hex: string) => Uint8Array.from(Buffer.from(hex.replace(/^0x/, ""), "hex"));

const EIP1559_TRANSACTION = hexBytes(
  "0x02e70180843b9aca0084773594008252089400000000000000000000000000000000000000008080c0",
);
const EIP2930_TRANSACTION = hexBytes(
  "0x01de0180018252089400000000000000000000000000000000000000008080c0",
);
const LEGACY_TRANSACTION = hexBytes(
  "0xdf80018252089400000000000000000000000000000000000000008080018080",
);
const R = "0x3796ba0dca371b3e73ee5cffd210ae7cc365a0762dad77762ee0fbf06dfad2bc";
const S = "0x3aab6cfa90ccd2091d4d59d2c405afa60b962e171315378dc4dfd1d04cbacfbd";
const PADDED_R_AND_S =
  "0000000000000000000000000000000000000000000000000000000000000001" +
  "0000000000000000000000000000000000000000000000000000000000000002";

describe("toEvmIntentSignature", () => {
  it("should map an EIP-1559 yParity of 1 to v 28", () => {
    expect(toEvmIntentSignature({ r: R, s: S, v: 1 }, EIP1559_TRANSACTION)).toBe(
      "0x3796ba0dca371b3e73ee5cffd210ae7cc365a0762dad77762ee0fbf06dfad2bc3aab6cfa90ccd2091d4d59d2c405afa60b962e171315378dc4dfd1d04cbacfbd1c",
    );
  });

  it("should map an EIP-2930 yParity of 0 to v 27 and pad r and s", () => {
    expect(toEvmIntentSignature({ r: "0x01", s: "0x02", v: 0 }, EIP2930_TRANSACTION)).toBe(
      `0x${PADDED_R_AND_S}1b`,
    );
  });

  it("should map an EIP-155 v of chainId * 2 + 36 to v 28", () => {
    expect(toEvmIntentSignature({ r: "0x01", s: "0x02", v: 38 }, LEGACY_TRANSACTION)).toBe(
      `0x${PADDED_R_AND_S}1c`,
    );
  });

  it("should keep a pre-EIP-155 v of 27", () => {
    expect(toEvmIntentSignature({ r: "0x01", s: "0x02", v: 27 }, LEGACY_TRANSACTION)).toBe(
      `0x${PADDED_R_AND_S}1b`,
    );
  });

  it("should lowercase r and s", () => {
    expect(
      toEvmIntentSignature(
        { r: R.toUpperCase().replace("0X", "0x"), s: S, v: 1 },
        EIP1559_TRANSACTION,
      ),
    ).toMatch(/^0x[0-9a-f]{130}$/);
  });

  it.each([
    ["a yParity above 1 on a typed transaction", { r: R, s: S, v: 2 }, EIP1559_TRANSACTION],
    ["a v below 35 on a legacy transaction", { r: R, s: S, v: 1 }, LEGACY_TRANSACTION],
    ["an r longer than 32 bytes", { r: `0x00${R.slice(2)}`, s: S, v: 1 }, EIP1559_TRANSACTION],
    ["a non-hex s", { r: R, s: "0xzz", v: 1 }, EIP1559_TRANSACTION],
    ["an empty transaction", { r: R, s: S, v: 1 }, new Uint8Array()],
  ])("should throw on %s", (_, signature, transaction) => {
    expect(() => toEvmIntentSignature(signature, transaction)).toThrow(
      AgentIntentSignatureFormatError,
    );
  });
});

describe("toSolanaIntentSignature", () => {
  it("should encode the 64-byte signature as lowercase hex without 0x", () => {
    expect(toSolanaIntentSignature(new Uint8Array(64).fill(0xab))).toBe("ab".repeat(64));
  });

  it.each([63, 65])("should throw on a %i-byte signature", length => {
    expect(() => toSolanaIntentSignature(new Uint8Array(length))).toThrow(
      AgentIntentSignatureFormatError,
    );
  });
});
