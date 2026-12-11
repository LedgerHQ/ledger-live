import { sha256 } from "@noble/hashes/sha2";
import { ASSOCIATED_TOKEN_PROGRAM_ADDRESS } from "@solana-program/token-2022";
import { type Address, getAddressDecoder, getAddressEncoder, isOffCurveAddress } from "@solana/kit";

const PROGRAM_DERIVED_ADDRESS_MARKER = new TextEncoder().encode("ProgramDerivedAddress");
const MAX_SEED_LENGTH = 32;
const MAX_SEEDS = 16;
const MAX_BUMP_SEED = 255;

function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function addressToBytes(value: Address): Uint8Array {
  return Uint8Array.from(getAddressEncoder().encode(value));
}

function endsWithProgramDerivedMarker(bytes: Uint8Array): boolean {
  const start = bytes.length - PROGRAM_DERIVED_ADDRESS_MARKER.length;
  return PROGRAM_DERIVED_ADDRESS_MARKER.every((byte, index) => bytes[start + index] === byte);
}

export function isOnCurve(value: Address): boolean {
  return !isOffCurveAddress(value);
}

export function createAddressWithSeed({
  baseAddress,
  seed,
  programAddress,
}: {
  baseAddress: Address;
  seed: string;
  programAddress: Address;
}): Address {
  const seedBytes = new TextEncoder().encode(seed);
  if (seedBytes.length > MAX_SEED_LENGTH) {
    throw new Error("Max seed length exceeded");
  }
  const programBytes = addressToBytes(programAddress);
  if (endsWithProgramDerivedMarker(programBytes)) {
    throw new Error("Seed ending with ProgramDerivedAddress is illegal");
  }
  const hash = sha256(concatBytes([addressToBytes(baseAddress), seedBytes, programBytes]));
  return getAddressDecoder().decode(hash);
}

export function findProgramDerivedAddress({
  programAddress,
  seeds,
}: {
  programAddress: Address;
  seeds: readonly Uint8Array[];
}): Address {
  if (seeds.length >= MAX_SEEDS || seeds.some(seed => seed.length > MAX_SEED_LENGTH)) {
    throw new Error("Invalid seeds");
  }
  const programBytes = addressToBytes(programAddress);
  for (let bump = MAX_BUMP_SEED; bump >= 0; bump--) {
    const hash = sha256(
      concatBytes([...seeds, Uint8Array.of(bump), programBytes, PROGRAM_DERIVED_ADDRESS_MARKER]),
    );
    const candidate = getAddressDecoder().decode(hash);
    if (!isOnCurve(candidate)) {
      return candidate;
    }
  }
  throw new Error("Unable to find a viable program address bump seed");
}

export function findAssociatedTokenAddress({
  owner,
  mint,
  tokenProgram,
}: {
  owner: Address;
  mint: Address;
  tokenProgram: Address;
}): Address {
  return findProgramDerivedAddress({
    programAddress: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
    seeds: [addressToBytes(owner), addressToBytes(tokenProgram), addressToBytes(mint)],
  });
}
