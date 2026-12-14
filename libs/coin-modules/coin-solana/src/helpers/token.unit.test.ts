import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import type { ParsedOnChainMintWithInfo } from "../network/chain/web3";
import { findAssociatedTokenAccountAddress, getAtaDataLengthForMint } from "./token";

const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const OTHER_MINT = "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo";
const ON_CURVE_OWNERS = [
  "3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D",
  "2SKNEcAnVCiKtFwWhYvj3QjSLepR4eh8rDpHab3xPtRD",
  "HHjc7SV8L1DfEywQm2kCWByEhy6SzFMThdaienMEUaFf",
];
const OFF_CURVE_OWNER = "8czYjmTuzoZEBC5dXDExuUrKMzHei6uwij6WmMnWoW4o";

const ASSOCIATED_TOKEN_ACCOUNTS: Array<[string, string, string, "spl-token" | "spl-token-2022"]> = [
  [ON_CURVE_OWNERS[0], MINT, "BwhZU7ufcbevBa2GfYjgS7Lf98rB8irdqAD8iZRAK6yt", "spl-token"],
  [ON_CURVE_OWNERS[0], MINT, "4Zf3CzcfpPayTTAAZ17n5HFwGCq3mZeR7G5q1raJEpY9", "spl-token-2022"],
  [ON_CURVE_OWNERS[0], OTHER_MINT, "3AXwUJcX14VUjjahfNHrCEGWcG4YkZpa2qqb2ALxtu2b", "spl-token"],
  [
    ON_CURVE_OWNERS[0],
    OTHER_MINT,
    "5QngpUikyQMiNE83noDr7xAbmktHDnqCaAJwU6NPr88h",
    "spl-token-2022",
  ],
  [ON_CURVE_OWNERS[1], MINT, "ENYvrDhhyjJxXzCVT79U8gpCjTVHetWJp1a8tZHpNW3", "spl-token"],
  [ON_CURVE_OWNERS[1], MINT, "4aEs5eFjkC5sZ2q1ekeVGpFNUR1MAveWhJuKhfMtL15i", "spl-token-2022"],
  [ON_CURVE_OWNERS[1], OTHER_MINT, "5i9uyWQq7c9cTuuzD3dwVoBVqHJShfAJDx4iAzzbPTLo", "spl-token"],
  [
    ON_CURVE_OWNERS[1],
    OTHER_MINT,
    "9ZvKgwk9FDsA1vHNFZJhRrddXQWxjb7tLcsUxxHWfsux",
    "spl-token-2022",
  ],
  [ON_CURVE_OWNERS[2], MINT, "579ibPi5sijDiEDVgdCuxqH5xcuX5W8V2BNhJae2Jdhk", "spl-token"],
  [ON_CURVE_OWNERS[2], MINT, "GKkVJcjx4iBMc638U2fAN5nzZbqi2QD3kA9joq7bbvST", "spl-token-2022"],
  [ON_CURVE_OWNERS[2], OTHER_MINT, "4cDbQsYFWqKD5cyLDSMnKaWicFZ2tjA7rxCVSrNRt2Xj", "spl-token"],
  [
    ON_CURVE_OWNERS[2],
    OTHER_MINT,
    "ChLQsmHjGd6EMpoC7gxdRQvFuFvPPWXpf3LdSjzAqMYx",
    "spl-token-2022",
  ],
];

describe("findAssociatedTokenAccountAddress", () => {
  it.each(ASSOCIATED_TOKEN_ACCOUNTS)(
    "derives for the owner %s and the mint %s the address %s",
    async (owner, mint, expected, program) => {
      expect(await findAssociatedTokenAccountAddress({ owner, mint, program })).toEqual(expected);
    },
  );

  it("derives a different address for each token program", async () => {
    const owner = ON_CURVE_OWNERS[0];

    expect(
      await findAssociatedTokenAccountAddress({
        owner,
        mint: MINT,
        program: PARSED_PROGRAMS.SPL_TOKEN,
      }),
    ).not.toEqual(
      await findAssociatedTokenAccountAddress({
        owner,
        mint: MINT,
        program: PARSED_PROGRAMS.SPL_TOKEN_2022,
      }),
    );
  });

  it("refuses an owner off the curve", async () => {
    await expect(
      findAssociatedTokenAccountAddress({
        owner: OFF_CURVE_OWNER,
        mint: MINT,
        program: PARSED_PROGRAMS.SPL_TOKEN,
      }),
    ).rejects.toThrow("Token owner is off curve");
  });
});

const mintWith = (program: string, extensions: string[]) =>
  ({
    onChainAcc: { data: { program } },
    info: { extensions: extensions.map(extension => ({ extension })) },
  }) as unknown as ParsedOnChainMintWithInfo;

describe("getAtaDataLengthForMint", () => {
  it.each([
    [[], 170],
    [["transferFeeConfig"], 182],
    [["confidentialTransferMint"], 469],
    [["transferFeeConfig", "confidentialTransferMint"], 481],
    [["nonTransferable"], 174],
    [["transferFeeConfig", "nonTransferable"], 186],
    [["confidentialTransferMint", "nonTransferable"], 473],
    [["transferFeeConfig", "confidentialTransferMint", "nonTransferable"], 485],
    [["transferHook"], 175],
    [["transferFeeConfig", "transferHook"], 187],
    [["confidentialTransferMint", "transferHook"], 474],
    [["transferFeeConfig", "confidentialTransferMint", "transferHook"], 486],
    [["nonTransferable", "transferHook"], 179],
    [["transferFeeConfig", "nonTransferable", "transferHook"], 191],
    [["confidentialTransferMint", "nonTransferable", "transferHook"], 478],
    [["transferFeeConfig", "confidentialTransferMint", "nonTransferable", "transferHook"], 490],
  ])(
    "sizes a Token-2022 account of a mint with %j at the length spl-token gave, %s",
    (extensions, length) => {
      expect(getAtaDataLengthForMint(mintWith(PARSED_PROGRAMS.SPL_TOKEN_2022, extensions))).toEqual(
        length,
      );
    },
  );

  it("ignores the mint extensions that add nothing to the account", () => {
    expect(
      getAtaDataLengthForMint(
        mintWith(PARSED_PROGRAMS.SPL_TOKEN_2022, ["metadataPointer", "permanentDelegate"]),
      ),
    ).toEqual(170);
  });

  it("sizes a classic token account at 165 bytes whatever the mint declares", () => {
    expect(
      getAtaDataLengthForMint(mintWith(PARSED_PROGRAMS.SPL_TOKEN, ["transferFeeConfig"])),
    ).toEqual(165);
  });
});
