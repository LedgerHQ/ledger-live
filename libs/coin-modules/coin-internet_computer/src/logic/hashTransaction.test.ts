import { hashTransaction } from "./hashTransaction";

const ADDRESS = "bc48adb687ce410003215edd17d4c6a576d4fe6b64e242bac382aa88ccf15417";

const base = {
  from: ADDRESS,
  to: ADDRESS,
  amount: 1n,
  fee: 0n,
  memo: 0n,
  created_at_time: 0n,
};

describe("hashTransaction", () => {
  // Regression vector: the SHA-256 of the canonically CBOR-encoded transfer. This hash
  // is the on-chain transaction identity, so a change here means the encoding drifted.
  it("produces the canonical ICP transaction hash", () => {
    const hash = hashTransaction({
      from: ADDRESS,
      to: ADDRESS,
      amount: 100000000n,
      fee: 10000n,
      memo: 0n,
      created_at_time: 1700000000000000000n,
    });
    expect(hash).toBe("e735ed6129e6e6b1b5e4922e3dce0f642afeb49c9eceafbdb037e75b941b44f6");
  });

  it.each([
    {
      name: "integers at 1- and 2-byte head boundaries",
      input: { ...base, amount: 23n, fee: 24n, memo: 255n, created_at_time: 256n },
      expected: "93c36cd673de3d4513b41d36df37afa54abfd79ff5a70991c166933499e20dab",
    },
    {
      name: "integers at 4- and 8-byte head boundaries",
      input: {
        ...base,
        amount: 65535n,
        fee: 65536n,
        memo: 4294967295n,
        created_at_time: 4294967296n,
      },
      expected: "b8c16bbb4851604a0fb8b410124704e8c2eb9f7ddfefa021c319654bf8fd41aa",
    },
    {
      name: "integers beyond Number precision up to u64 max",
      input: {
        ...base,
        amount: 9007199254740992n,
        fee: 9007199254740993n,
        memo: 18446744073709551615n,
      },
      expected: "2d33c64af68f954318f53c1334800b323360437760f8c983481fffac85d3ab02",
    },
    {
      name: "multibyte text at the 23/24 UTF-8 byte boundary",
      input: { ...base, from: "é".repeat(11) + "a", to: "é".repeat(12) },
      expected: "85551aeba6abe33cc45e572ac0f760eece6e0230edc7edfee231be6bad4875e9",
    },
    {
      name: "empty text",
      input: { ...base, from: "", amount: 0n },
      expected: "af5e7f1d5e4e6e7835ec70d84652fcee75b98e2f0def760277985a5e663749df",
    },
  ])("matches the canonical CBOR hash for $name", ({ input, expected }) => {
    expect(hashTransaction(input)).toBe(expected);
  });

  it("changes when a field changes", () => {
    expect(hashTransaction({ ...base, amount: 2n })).not.toBe(hashTransaction(base));
    expect(hashTransaction({ ...base, memo: 1n })).not.toBe(hashTransaction(base));
  });

  it.each(["amount", "fee", "memo", "created_at_time"] as const)(
    "rejects %s outside the u64 range",
    field => {
      expect(() => hashTransaction({ ...base, [field]: -1n })).toThrow(RangeError);
      expect(() => hashTransaction({ ...base, [field]: 2n ** 64n })).toThrow(RangeError);
    },
  );
});
