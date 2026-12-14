import { createHash } from "node:crypto";
import { ASSOCIATED_TOKEN_PROGRAM_ADDRESS } from "@solana-program/token-2022";
import {
  address as toAddress,
  getAddressDecoder,
  getAddressEncoder,
  isOffCurveAddress,
  type Address,
} from "@solana/kit";

import { getTokenAccountProgramId } from "../helpers/token";
import type { SolanaTokenProgram } from "../types";

const MARKER = Buffer.from("ProgramDerivedAddress");

const bytesOf = (value: string) => Buffer.from(getAddressEncoder().encode(toAddress(value)));

export function findProgramDerivedAddressSync({
  programAddress,
  seeds,
}: {
  programAddress: string;
  seeds: readonly Uint8Array[];
}): Address {
  for (let bump = 255; bump >= 0; bump--) {
    const hash = createHash("sha256")
      .update(Buffer.concat([...seeds, Uint8Array.of(bump), bytesOf(programAddress), MARKER]))
      .digest();
    const candidate = getAddressDecoder().decode(hash);
    if (isOffCurveAddress(candidate)) {
      return candidate;
    }
  }
  throw new Error("No viable bump seed");
}

export function findAssociatedTokenAddressSync({
  owner,
  mint,
  tokenProgram,
}: {
  owner: string;
  mint: string;
  tokenProgram: string;
}): Address {
  return findProgramDerivedAddressSync({
    programAddress: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
    seeds: [bytesOf(owner), bytesOf(tokenProgram), bytesOf(mint)],
  });
}

export function findAssociatedTokenAccountAddressSync({
  owner,
  mint,
  program,
}: {
  owner: string;
  mint: string;
  program: SolanaTokenProgram;
}): Address {
  return findAssociatedTokenAddressSync({
    owner,
    mint,
    tokenProgram: getTokenAccountProgramId(program),
  });
}
