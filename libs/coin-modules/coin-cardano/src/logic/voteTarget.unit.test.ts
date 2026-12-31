import bech32 from "bech32";
import { CardanoInvalidDRepId } from "../errors";
import {
  ABSTAIN_VOTE_TARGET,
  NO_CONFIDENCE_VOTE_TARGET,
  createDRepVoteTarget,
  formatDRepId,
  isSameVoteTarget,
  normalizeVoteTarget,
  parseDRepId,
  voteTargetFromBackend,
  type DRepCredential,
  type VoteTarget,
} from "./voteTarget";

const ZEROS = "00".repeat(28);
const ONES = "11".repeat(28);
const SEQUENCE = Array.from({ length: 28 }, (_, i) => i.toString(16).padStart(2, "0")).join("");

const CIP129_KEY_VECTOR = {
  name: "CIP-129 key hash vector",
  dRepId: "drep1ygqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq7vlc9n",
  credential: { type: "keyHash", hash: ZEROS },
} as const;

const KEY_ONES_VECTOR = {
  name: "key hash",
  dRepId: "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz",
  credential: { type: "keyHash", hash: ONES },
} as const;

const SCRIPT_ZEROS_VECTOR = {
  name: "script hash",
  dRepId: "drep1yvqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq770f95",
  credential: { type: "scriptHash", hash: ZEROS },
} as const;

const SEQUENCE_KEY_VECTOR = {
  name: "key hash with distinct bytes",
  dRepId: "drep1ygqqzqsrqszsvpcgpy9qkrqdpc83qygjzv2p29shrqv35xc6zv3a4",
  credential: { type: "keyHash", hash: SEQUENCE },
} as const;

const vectors: Array<{ name: string; dRepId: string; credential: DRepCredential }> = [
  CIP129_KEY_VECTOR,
  KEY_ONES_VECTOR,
  SEQUENCE_KEY_VECTOR,
  SCRIPT_ZEROS_VECTOR,
  {
    name: "script hash with repeated bytes",
    dRepId: "drep1yvg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg4cu9v9",
    credential: { type: "scriptHash", hash: ONES },
  },
  {
    name: "script hash with distinct bytes",
    dRepId: "drep1yvqqzqsrqszsvpcgpy9qkrqdpc83qygjzv2p29shrqv35xc6suqaj",
    credential: { type: "scriptHash", hash: SEQUENCE },
  },
];

const encodeRaw = (prefix: string, bytes: number[]) =>
  bech32.encode(prefix, bech32.toWords(Buffer.from(bytes)));

describe("DRep ID", () => {
  describe("parseDRepId", () => {
    it.each(vectors)("parses the $name", ({ dRepId, credential }) => {
      expect(parseDRepId(dRepId)).toEqual(credential);
    });

    it("parses an upper-case ID", () => {
      expect(parseDRepId(CIP129_KEY_VECTOR.dRepId.toUpperCase())).toEqual(
        CIP129_KEY_VECTOR.credential,
      );
    });

    it.each([
      ["an empty string", ""],
      ["a non-bech32 string", "not-a-drep-id"],
      ["a corrupted checksum", "drep1ygqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq7vlc9m"],
      ["a mixed-case ID", "DREP1ygqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq7vlc9n"],
      ["the DRep hex form", `22${ZEROS}`],
      ["an ID with surrounding whitespace", ` ${CIP129_KEY_VECTOR.dRepId} `],
      ["an ID over the bech32 length limit", `drep1${"q".repeat(100)}`],
    ])("rejects %s", (_name, dRepId) => {
      expect(() => parseDRepId(dRepId)).toThrow(CardanoInvalidDRepId);
    });

    it.each([undefined, null, 42, {}])("rejects the non-string input %p", input => {
      // @ts-expect-error input of the wrong type, as an untyped caller could pass
      expect(() => parseDRepId(input)).toThrow(CardanoInvalidDRepId);
    });

    it("rejects a CIP-105 key hash ID, which has no header byte, saying it is CIP-105", () => {
      const cip105 = encodeRaw("drep", Array(28).fill(0x11));
      expect(() => parseDRepId(cip105)).toThrow(/CIP-105/);
    });

    it("rejects a CIP-105 script hash ID, saying it is CIP-105", () => {
      const cip105Script = encodeRaw("drep_script", Array(28).fill(0x11));
      expect(() => parseDRepId(cip105Script)).toThrow(/CIP-105/);
    });

    it("rejects an ID whose hash is too short", () => {
      const dRepId = encodeRaw("drep", [0x22, ...Array(27).fill(0)]);
      expect(() => parseDRepId(dRepId)).toThrow(CardanoInvalidDRepId);
    });

    it("rejects a valid DRep payload under another prefix", () => {
      const otherPrefix = encodeRaw("cc_hot", [0x22, ...Array(28).fill(0)]);
      expect(() => parseDRepId(otherPrefix)).toThrow(/unexpected prefix/);
    });

    it("rejects an ID in which a character folds to ASCII in lower case", () => {
      const kelvinSign = "\u212a";
      const foldedId = SEQUENCE_KEY_VECTOR.dRepId.toUpperCase().replace("K", kelvinSign);
      expect(foldedId).not.toBe(SEQUENCE_KEY_VECTOR.dRepId.toUpperCase());
      expect(() => parseDRepId(foldedId)).toThrow(CardanoInvalidDRepId);
    });

    it("rejects a header with a key type other than DRep", () => {
      const ccHotHeader = encodeRaw("drep", [0x02, ...Array(28).fill(0)]);
      expect(() => parseDRepId(ccHotHeader)).toThrow(CardanoInvalidDRepId);
    });

    it.each([0x20, 0x21, 0x24])("rejects the unknown credential type in header %s", header => {
      const dRepId = encodeRaw("drep", [header, ...Array(28).fill(0)]);
      expect(() => parseDRepId(dRepId)).toThrow(CardanoInvalidDRepId);
    });

    it("rejects an ID whose hash is too long", () => {
      const dRepId = encodeRaw("drep", [0x22, ...Array(32).fill(0)]);
      expect(() => parseDRepId(dRepId)).toThrow(CardanoInvalidDRepId);
    });

    it("carries the rejected ID on the error", () => {
      expect(() => parseDRepId("nope")).toThrow(expect.objectContaining({ dRepId: "nope" }));
    });
  });

  describe("formatDRepId", () => {
    it.each(vectors)("formats the $name", ({ dRepId, credential }) => {
      expect(formatDRepId(credential)).toBe(dRepId);
    });

    it("accepts an upper-case hash", () => {
      expect(
        formatDRepId({ type: "keyHash", hash: SEQUENCE_KEY_VECTOR.credential.hash.toUpperCase() }),
      ).toBe(SEQUENCE_KEY_VECTOR.dRepId);
    });

    it("rejects a hash that is not a string, even when it stringifies to valid hex", () => {
      // @ts-expect-error hash of the wrong type, as an untyped caller could pass
      expect(() => formatDRepId({ type: "keyHash", hash: [ONES] })).toThrow(CardanoInvalidDRepId);
    });

    it.each(["constructor", "toString", "__proto__"])(
      "rejects the inherited property name %s as a credential type",
      type => {
        // @ts-expect-error credential type outside the union, as an untyped caller could pass
        expect(() => formatDRepId({ type, hash: ONES })).toThrow(CardanoInvalidDRepId);
      },
    );

    it.each([
      ["too short", "11".repeat(27)],
      ["too long", "11".repeat(29)],
      ["not hex", "zz".repeat(28)],
      ["empty", ""],
    ])("rejects a hash that is %s", (_name, hash) => {
      expect(() => formatDRepId({ type: "keyHash", hash })).toThrow(CardanoInvalidDRepId);
    });

    it("rejects an unknown credential type", () => {
      // @ts-expect-error credential type outside the union, as an untyped caller could pass
      expect(() => formatDRepId({ type: "pointer", hash: ONES })).toThrow(CardanoInvalidDRepId);
    });

    it.each(vectors)("round-trips the $name", ({ credential }) => {
      expect(parseDRepId(formatDRepId(credential))).toEqual(credential);
    });
  });

  describe("createDRepVoteTarget", () => {
    it("targets a DRep by its CIP-129 ID", () => {
      expect(createDRepVoteTarget(SCRIPT_ZEROS_VECTOR.dRepId)).toEqual({
        type: "drep",
        dRepId: SCRIPT_ZEROS_VECTOR.dRepId,
      });
    });

    it("normalises the ID to lower case", () => {
      expect(createDRepVoteTarget(KEY_ONES_VECTOR.dRepId.toUpperCase())).toEqual({
        type: "drep",
        dRepId: KEY_ONES_VECTOR.dRepId,
      });
    });

    it("rejects an invalid DRep ID", () => {
      expect(() => createDRepVoteTarget("drep1invalid")).toThrow(CardanoInvalidDRepId);
    });
  });

  describe("predefined vote targets", () => {
    it("names Always Abstain and Always No Confidence explicitly", () => {
      expect(ABSTAIN_VOTE_TARGET).toEqual({ type: "abstain" });
      expect(NO_CONFIDENCE_VOTE_TARGET).toEqual({ type: "noConfidence" });
    });
  });

  describe("normalizeVoteTarget", () => {
    it("returns a DRep target with its ID in canonical lowercase form", () => {
      expect(
        normalizeVoteTarget({ type: "drep", dRepId: SEQUENCE_KEY_VECTOR.dRepId.toUpperCase() }),
      ).toEqual({ type: "drep", dRepId: SEQUENCE_KEY_VECTOR.dRepId });
    });

    it.each([ABSTAIN_VOTE_TARGET, NO_CONFIDENCE_VOTE_TARGET])("returns %p unchanged", target => {
      expect(normalizeVoteTarget(target)).toEqual(target);
    });

    it.each([
      ["no target", undefined],
      ["an unknown target type", { type: "pool" } as unknown as VoteTarget],
      ["an invalid DRep ID", { type: "drep", dRepId: "drep1invalid" } as VoteTarget],
    ])("rejects %s with CardanoInvalidDRepId", (_name, target) => {
      expect(() => normalizeVoteTarget(target)).toThrow(CardanoInvalidDRepId);
    });
  });

  describe("isSameVoteTarget", () => {
    const keyTarget: VoteTarget = { type: "drep", dRepId: KEY_ONES_VECTOR.dRepId };
    const scriptTarget: VoteTarget = { type: "drep", dRepId: SCRIPT_ZEROS_VECTOR.dRepId };

    it.each<[string, VoteTarget, string | undefined, boolean]>([
      ["a key DRep and its CIP-129 hex", keyTarget, `22${ONES}`, true],
      ["a key DRep and its CIP-129 hex in uppercase", keyTarget, `22${ONES}`.toUpperCase(), true],
      ["a script DRep and its CIP-129 hex", scriptTarget, `23${ZEROS}`, true],
      ["a key DRep and the script DRep with the same hash", keyTarget, `23${ONES}`, false],
      ["a DRep and another DRep", keyTarget, `22${ZEROS}`, false],
      ["Always Abstain and code 2", ABSTAIN_VOTE_TARGET, "2", true],
      ["Always No Confidence and code 3", NO_CONFIDENCE_VOTE_TARGET, "3", true],
      ["Always Abstain and code 3", ABSTAIN_VOTE_TARGET, "3", false],
      ["Always Abstain and no vote delegation", ABSTAIN_VOTE_TARGET, undefined, false],
      ["a DRep and no vote delegation", keyTarget, undefined, false],
    ])("compares %s", (_name, target, dRepHex, expected) => {
      expect(isSameVoteTarget(target, dRepHex)).toBe(expected);
    });
  });

  describe("voteTargetFromBackend", () => {
    const header = (credential: DRepCredential) => (credential.type === "keyHash" ? "22" : "23");

    it.each(vectors)("reads the CIP-129 hex of the $name", ({ dRepId, credential }) => {
      expect(voteTargetFromBackend(`${header(credential)}${credential.hash}`)).toEqual({
        type: "drep",
        dRepId,
      });
    });

    it("reads the CIP-129 hex in uppercase", () => {
      const hash = "ab".repeat(28);
      expect(voteTargetFromBackend(`22${hash}`.toUpperCase())).toEqual({
        type: "drep",
        dRepId: formatDRepId({ type: "keyHash", hash }),
      });
    });

    it.each([
      ["2", ABSTAIN_VOTE_TARGET],
      ["3", NO_CONFIDENCE_VOTE_TARGET],
    ])("reads code %s as its predefined target", (code, target) => {
      expect(voteTargetFromBackend(code)).toEqual(target);
    });

    it.each<[string, string | undefined]>([
      ["nothing", undefined],
      ["an empty string", ""],
      ["an unknown short code", "4"],
      ["a hash without a header byte", ONES],
      ["a payload with a trailing byte", `22${ONES}00`],
      ["a payload that is not hex", `22${"zz".repeat(28)}`],
      ["a committee header", `12${ONES}`],
      ["an unknown credential type", `20${ONES}`],
    ])("returns undefined for %s", (_name, dRepHex) => {
      expect(voteTargetFromBackend(dRepHex)).toBeUndefined();
    });

    it.each(vectors)("agrees with isSameVoteTarget for the $name", ({ dRepId, credential }) => {
      const dRepHex = `${header(credential)}${credential.hash}`;
      const target = voteTargetFromBackend(dRepHex);

      expect(target).toEqual({ type: "drep", dRepId });
      expect(target && isSameVoteTarget(target, dRepHex)).toBe(true);
    });
  });
});
