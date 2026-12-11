import { sha256 } from "@noble/hashes/sha2";
import {
  ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
  findAssociatedTokenPda,
  TOKEN_2022_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import {
  type Address,
  address,
  createAddressWithSeed as kitCreateAddressWithSeed,
  getAddressDecoder,
} from "@solana/kit";
import {
  createAddressWithSeed,
  findAssociatedTokenAddress,
  findProgramDerivedAddress,
  isOnCurve,
} from "./pda";

const USDC_MINT = address("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
const STAKE_PROGRAM = address("Stake11111111111111111111111111111111111111");

const OWNERS = [
  "3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D",
  "2SKNEcAnVCiKtFwWhYvj3QjSLepR4eh8rDpHab3xPtRD",
  "8czYjmTuzoZEBC5dXDExuUrKMzHei6uwij6WmMnWoW4o",
  "HHjc7SV8L1DfEywQm2kCWByEhy6SzFMThdaienMEUaFf",
  "1KsF3tZjgA5TgU9GkvjRECmUfUDkqo1YqeMf5PFAkjH",
  "5qhsxsKCtnFL6LJZgSExcFaHHSLvYachjtVjj7wNVR89",
].map(owner => address(owner));

const ON_CURVE = [true, true, false, true, true, true];

const ATA_TOKEN = [
  "BwhZU7ufcbevBa2GfYjgS7Lf98rB8irdqAD8iZRAK6yt",
  "ENYvrDhhyjJxXzCVT79U8gpCjTVHetWJp1a8tZHpNW3",
  "GrGSay7CpxruErjyBUqMPgng4StFG8wqcywhwyZfCjGq",
  "579ibPi5sijDiEDVgdCuxqH5xcuX5W8V2BNhJae2Jdhk",
  "9ELnSQhtDC97JdsA21WHr2F5sx8uMCENSR7bdZjVcgt4",
  "DT7unQguyx8JS8TdGNY9o7X1kxJsv4jfrkWpSP84bMyd",
];

const ATA_TOKEN_2022 = [
  "4Zf3CzcfpPayTTAAZ17n5HFwGCq3mZeR7G5q1raJEpY9",
  "4aEs5eFjkC5sZ2q1ekeVGpFNUR1MAveWhJuKhfMtL15i",
  "Bfh8udjwC7qpAtj6duvNYjvDQsZq6fqvbP8h73HkAaq4",
  "GKkVJcjx4iBMc638U2fAN5nzZbqi2QD3kA9joq7bbvST",
  "E7x2PydY9q6acf1Bjm6wPX6nvCA56F5opbcHFFxheFgX",
  "9wRcqyaE78fY4Vtogi1dieFaaHin4rjMsTvtK9jvt1Pq",
];

const STAKE_SEED_0 = [
  "YmVjtbuKD5kNLufezpkAcp6uLm3hoSbwpbnRD6PbGzQ",
  "Dt875Mz5Fmd1sDCigQDzzrNcbqp2Gz3nRGSRia73pM2m",
  "DeLG5DB6RqbuU5mL8uBwMFXzpr1G1PvP2DXE7C3KQSY9",
  "GjAnV1syRyo3eUNpPpXRiqqStC4FZ5fUUfCiSsNn7w6G",
  "CbSMwSbY9ma2SxrvhfqaXKvFkfERN7T59S75d3KBZ9CT",
  "8wZzwWp8wMpPg99JCwGXH8fK6R4Rf8BryAr2SFMHN9jz",
];

function pseudoRandomAddresses(count: number): Address[] {
  return Array.from({ length: count }, (_, index) =>
    getAddressDecoder().decode(sha256(new TextEncoder().encode(`differential-owner-${index}`))),
  );
}

describe("isOnCurve", () => {
  it.each(OWNERS.map((owner, index) => [owner, ON_CURVE[index]] as const))(
    "matches the web3.js reference for %s",
    (owner, expected) => {
      expect(isOnCurve(owner)).toEqual(expected);
    },
  );
});

describe("findAssociatedTokenAddress", () => {
  it.each(OWNERS.map((owner, index) => [owner, ATA_TOKEN[index]] as const))(
    "derives the Token program ATA of %s like spl-token",
    (owner, expected) => {
      expect(
        findAssociatedTokenAddress({
          owner,
          mint: USDC_MINT,
          tokenProgram: TOKEN_PROGRAM_ADDRESS,
        }),
      ).toEqual(expected);
    },
  );

  it.each(OWNERS.map((owner, index) => [owner, ATA_TOKEN_2022[index]] as const))(
    "derives the Token-2022 ATA of %s like spl-token",
    (owner, expected) => {
      expect(
        findAssociatedTokenAddress({
          owner,
          mint: USDC_MINT,
          tokenProgram: TOKEN_2022_PROGRAM_ADDRESS,
        }),
      ).toEqual(expected);
    },
  );

  it("derives the same ATA as Kit for 200 owners and both token programs", async () => {
    const owners = pseudoRandomAddresses(200);
    const tokenPrograms = [TOKEN_PROGRAM_ADDRESS, TOKEN_2022_PROGRAM_ADDRESS];

    const expected = await Promise.all(
      owners.flatMap(owner =>
        tokenPrograms.map(async tokenProgram => {
          const [ata] = await findAssociatedTokenPda({ owner, mint: USDC_MINT, tokenProgram });
          return ata;
        }),
      ),
    );
    const actual = owners.flatMap(owner =>
      tokenPrograms.map(tokenProgram =>
        findAssociatedTokenAddress({ owner, mint: USDC_MINT, tokenProgram }),
      ),
    );

    expect(actual).toEqual(expected);
  });
});

describe("createAddressWithSeed", () => {
  it.each(OWNERS.map((owner, index) => [owner, STAKE_SEED_0[index]] as const))(
    "derives the stake seed address of %s like web3.js",
    (baseAddress, expected) => {
      expect(
        createAddressWithSeed({ baseAddress, seed: "stake:0", programAddress: STAKE_PROGRAM }),
      ).toEqual(expected);
    },
  );

  it("accepts an empty seed like web3.js", () => {
    expect(
      createAddressWithSeed({
        baseAddress: OWNERS[0],
        seed: "",
        programAddress: STAKE_PROGRAM,
      }),
    ).toEqual("HuMx1jcZFBYeJR7ihoaMeFP1noZEr9S6CWXG9AW9M1iv");
  });

  it("accepts a 32 bytes seed like web3.js", () => {
    expect(
      createAddressWithSeed({
        baseAddress: OWNERS[0],
        seed: "a".repeat(32),
        programAddress: STAKE_PROGRAM,
      }),
    ).toEqual("HyD2pEnqX6i77iWP6gckovzReufLNHjRDf1HbRCt6gCP");
  });

  it("derives the same address as Kit for 200 bases and several seeds", async () => {
    const bases = pseudoRandomAddresses(200);
    const seeds = ["", "stake:0", "stake:1", "é".repeat(16)];

    const expected = await Promise.all(
      bases.flatMap(baseAddress =>
        seeds.map(seed =>
          kitCreateAddressWithSeed({ baseAddress, seed, programAddress: STAKE_PROGRAM }),
        ),
      ),
    );
    const actual = bases.flatMap(baseAddress =>
      seeds.map(seed =>
        createAddressWithSeed({ baseAddress, seed, programAddress: STAKE_PROGRAM }),
      ),
    );

    expect(actual).toEqual(expected);
  });

  it("measures the seed length in bytes, not in characters", () => {
    expect(() =>
      createAddressWithSeed({
        baseAddress: OWNERS[0],
        seed: "é".repeat(17),
        programAddress: STAKE_PROGRAM,
      }),
    ).toThrow("Max seed length exceeded");
  });

  it("rejects a seed longer than 32 bytes", () => {
    expect(() =>
      createAddressWithSeed({
        baseAddress: OWNERS[0],
        seed: "a".repeat(33),
        programAddress: STAKE_PROGRAM,
      }),
    ).toThrow("Max seed length exceeded");
  });

  it("rejects a program address ending with the program derived address marker", () => {
    const markerBytes = new TextEncoder().encode("ProgramDerivedAddress");
    const programAddress = getAddressDecoder().decode(
      Uint8Array.from([...new Uint8Array(32 - markerBytes.length), ...markerBytes]),
    );

    expect(() =>
      createAddressWithSeed({ baseAddress: OWNERS[0], seed: "seed", programAddress }),
    ).toThrow("Seed ending with ProgramDerivedAddress is illegal");
  });
});

describe("findProgramDerivedAddress", () => {
  const programAddress = ASSOCIATED_TOKEN_PROGRAM_ADDRESS;
  const seedsOf = (count: number, length = 1) =>
    Array.from({ length: count }, (_, index) => new Uint8Array(length).fill(index));

  it("derives an address from 15 seeds, the bump being the 16th", () => {
    expect(() => findProgramDerivedAddress({ programAddress, seeds: seedsOf(15) })).not.toThrow();
  });

  it("refuses 16 seeds, which the bump would make 17", () => {
    expect(() => findProgramDerivedAddress({ programAddress, seeds: seedsOf(16) })).toThrow(
      "Invalid seeds",
    );
  });

  it("refuses a seed longer than 32 bytes", () => {
    expect(() => findProgramDerivedAddress({ programAddress, seeds: seedsOf(1, 33) })).toThrow(
      "Invalid seeds",
    );
  });
});
