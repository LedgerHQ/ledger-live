import {
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import { findAssociatedTokenAccountAddress } from "./token";

const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const OTHER_MINT = "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo";
const ON_CURVE_OWNERS = [
  "3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D",
  "2SKNEcAnVCiKtFwWhYvj3QjSLepR4eh8rDpHab3xPtRD",
  "HHjc7SV8L1DfEywQm2kCWByEhy6SzFMThdaienMEUaFf",
];
const OFF_CURVE_OWNER = "8czYjmTuzoZEBC5dXDExuUrKMzHei6uwij6WmMnWoW4o";

describe("findAssociatedTokenAccountAddress", () => {
  it.each(
    ON_CURVE_OWNERS.flatMap(owner =>
      [MINT, OTHER_MINT].flatMap(mint => [
        [owner, mint, PARSED_PROGRAMS.SPL_TOKEN, TOKEN_PROGRAM_ID] as const,
        [owner, mint, PARSED_PROGRAMS.SPL_TOKEN_2022, TOKEN_2022_PROGRAM_ID] as const,
      ]),
    ),
  )(
    "derives the same address as spl-token for %s, %s and %s",
    (owner, mint, program, programId) => {
      const expected = getAssociatedTokenAddressSync(
        new PublicKey(mint),
        new PublicKey(owner),
        undefined,
        programId,
      ).toBase58();

      expect(findAssociatedTokenAccountAddress({ owner, mint, program })).toEqual(expected);
    },
  );

  it("derives a different address for each token program", () => {
    const owner = ON_CURVE_OWNERS[0];

    expect(
      findAssociatedTokenAccountAddress({ owner, mint: MINT, program: PARSED_PROGRAMS.SPL_TOKEN }),
    ).not.toEqual(
      findAssociatedTokenAccountAddress({
        owner,
        mint: MINT,
        program: PARSED_PROGRAMS.SPL_TOKEN_2022,
      }),
    );
  });

  it("refuses an owner off the curve like spl-token does", () => {
    expect(() =>
      getAssociatedTokenAddressSync(new PublicKey(MINT), new PublicKey(OFF_CURVE_OWNER)),
    ).toThrow(Error);
    expect(() =>
      findAssociatedTokenAccountAddress({
        owner: OFF_CURVE_OWNER,
        mint: MINT,
        program: PARSED_PROGRAMS.SPL_TOKEN,
      }),
    ).toThrow("Token owner is off curve");
  });
});
