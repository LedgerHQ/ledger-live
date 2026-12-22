import bech32 from "bech32";
import { CardanoInvalidDRepId } from "../errors";

export type DRepCredentialType = "keyHash" | "scriptHash";

/** A DRep credential: the credential type and its 28-byte hash as hex. */
export type DRepCredential = {
  type: DRepCredentialType;
  hash: string;
};

/** `dRepId` is the CIP-129 bech32 form, the only form shown to users. */
export type VoteTarget =
  | { type: "drep"; dRepId: string }
  | { type: "abstain" }
  | { type: "noConfidence" };

export const ABSTAIN_VOTE_TARGET: VoteTarget = { type: "abstain" };
export const NO_CONFIDENCE_VOTE_TARGET: VoteTarget = { type: "noConfidence" };

const DREP_PREFIX = "drep";
const DREP_KEY_TYPE = 0b0010;
const KEY_HASH_NIBBLE = 0b0010;
const SCRIPT_HASH_NIBBLE = 0b0011;
const CREDENTIAL_HASH_BYTES = 28;
const HEX_HASH = new RegExp(`^[0-9a-f]{${CREDENTIAL_HASH_BYTES * 2}}$`, "i");
const PRINTABLE_ASCII = /^[\x21-\x7e]+$/;

function credentialTypeOf(nibble: number): DRepCredentialType | undefined {
  switch (nibble) {
    case KEY_HASH_NIBBLE:
      return "keyHash";
    case SCRIPT_HASH_NIBBLE:
      return "scriptHash";
    default:
      return undefined;
  }
}

function nibbleOf(type: DRepCredentialType): number | undefined {
  switch (type) {
    case "keyHash":
      return KEY_HASH_NIBBLE;
    case "scriptHash":
      return SCRIPT_HASH_NIBBLE;
    default:
      return undefined;
  }
}

/** Parses a CIP-129 DRep ID. The CIP-105 form has no header byte and is rejected. */
export function parseDRepId(dRepId: string): DRepCredential {
  const invalid = (reason: string) =>
    new CardanoInvalidDRepId(`Invalid DRep ID: ${reason}`, { dRepId });

  if (typeof dRepId !== "string") throw invalid("not a string");
  if (!PRINTABLE_ASCII.test(dRepId)) throw invalid("not a valid bech32 string");

  const decoded = bech32.decodeUnsafe(dRepId);
  const payload = decoded && bech32.fromWordsUnsafe(decoded.words);
  if (!decoded || !payload) throw invalid("not a valid bech32 string");
  if (decoded.prefix === `${DREP_PREFIX}_script`) throw invalid("CIP-105 IDs are not supported");
  if (decoded.prefix !== DREP_PREFIX) throw invalid(`unexpected prefix "${decoded.prefix}"`);

  const bytes = Buffer.from(payload);
  if (bytes.length === CREDENTIAL_HASH_BYTES) throw invalid("CIP-105 IDs are not supported");
  if (bytes.length !== CREDENTIAL_HASH_BYTES + 1) throw invalid("unexpected length");

  const header = bytes[0];
  if (header >> 4 !== DREP_KEY_TYPE) throw invalid("not a DRep header");
  const type = credentialTypeOf(header & 0b1111);
  if (!type) throw invalid("unknown credential type");

  return { type, hash: bytes.subarray(1).toString("hex") };
}

/** Formats a DRep credential as a CIP-129 DRep ID. */
export function formatDRepId({ type, hash }: DRepCredential): string {
  const nibble = nibbleOf(type);
  if (nibble === undefined) {
    throw new CardanoInvalidDRepId("Invalid DRep credential type", { type });
  }
  if (typeof hash !== "string" || !HEX_HASH.test(hash)) {
    throw new CardanoInvalidDRepId("Invalid DRep credential hash", { hash });
  }
  const header = (DREP_KEY_TYPE << 4) | nibble;
  const bytes = Buffer.concat([Buffer.from([header]), Buffer.from(hash, "hex")]);
  return bech32.encode(DREP_PREFIX, bech32.toWords(bytes));
}

/** Builds the vote target for a DRep, validating the ID and normalising it to lowercase. */
export function createDRepVoteTarget(dRepId: string): VoteTarget {
  return { type: "drep", dRepId: formatDRepId(parseDRepId(dRepId)) };
}

/**
 * Validates a vote target and returns it in canonical form. A target restored from raw JSON may
 * carry an ID spelled differently from the one the device derives from the hash.
 */
export function normalizeVoteTarget(target: VoteTarget | undefined): VoteTarget {
  switch (target?.type) {
    case "drep":
      return createDRepVoteTarget(target.dRepId);
    case "abstain":
      return ABSTAIN_VOTE_TARGET;
    case "noConfidence":
      return NO_CONFIDENCE_VOTE_TARGET;
    default:
      throw new CardanoInvalidDRepId("Missing vote target");
  }
}

// The delegation endpoint reports Always Abstain / Always No Confidence as these codes, and a DRep
// as the CIP-129 payload in hex (header byte + hash).
const BACKEND_ABSTAIN = "2";
const BACKEND_NO_CONFIDENCE = "3";

const BACKEND_DREP_PAYLOAD = new RegExp(`^[0-9a-f]{${(CREDENTIAL_HASH_BYTES + 1) * 2}}$`, "i");

/** Reads the backend's `dRepHex`. An unknown code gives undefined, so it cannot fail a history sync. */
export function voteTargetFromBackend(dRepHex: string | undefined): VoteTarget | undefined {
  if (dRepHex === BACKEND_ABSTAIN) return ABSTAIN_VOTE_TARGET;
  if (dRepHex === BACKEND_NO_CONFIDENCE) return NO_CONFIDENCE_VOTE_TARGET;
  if (typeof dRepHex !== "string" || !BACKEND_DREP_PAYLOAD.test(dRepHex)) return undefined;

  const bytes = Buffer.from(dRepHex, "hex");
  if (bytes[0] >> 4 !== DREP_KEY_TYPE) return undefined;
  const type = credentialTypeOf(bytes[0] & 0b1111);
  if (!type) return undefined;

  return { type: "drep", dRepId: formatDRepId({ type, hash: bytes.subarray(1).toString("hex") }) };
}

/** Whether `target` is the vote delegation the delegation endpoint reports as `dRepHex`. */
export function isSameVoteTarget(target: VoteTarget, dRepHex: string | undefined): boolean {
  if (!dRepHex) return false;
  switch (target.type) {
    case "abstain":
      return dRepHex === BACKEND_ABSTAIN;
    case "noConfidence":
      return dRepHex === BACKEND_NO_CONFIDENCE;
    case "drep": {
      const { words } = bech32.decode(formatDRepId(parseDRepId(target.dRepId)));
      const payloadHex = Buffer.from(bech32.fromWords(words)).toString("hex");
      return dRepHex.toLowerCase() === payloadHex;
    }
  }
}
