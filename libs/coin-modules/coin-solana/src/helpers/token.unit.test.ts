import { PublicKey } from "@solana/web3.js";
import { create } from "superstruct";
import { MintAccountInfo } from "../network/chain/account/token";
import type { ParsedOnChainMintWithInfo } from "../network/chain/web3";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import { findAssociatedTokenAddress, getAtaDataLengthForMint, TOKEN_PROGRAM_ID } from "./token";

const AUTHORITY = PublicKey.default.toBase58();

const transferFee = { epoch: 0, maximumFee: 0, transferFeeBasisPoints: 0 };

const EXTENSIONS = {
  transferFeeConfig: {
    extension: "transferFeeConfig",
    state: {
      newerTransferFee: transferFee,
      olderTransferFee: transferFee,
      transferFeeConfigAuthority: null,
      withdrawWithheldAuthority: null,
      withheldAmount: 0,
    },
  },
  confidentialTransferMint: {
    extension: "confidentialTransferMint",
    state: { authority: AUTHORITY, autoApproveNewAccounts: false, auditorElgamalPubkey: null },
  },
  nonTransferable: { extension: "nonTransferable" },
  transferHook: {
    extension: "transferHook",
    state: { authority: null, programId: AUTHORITY },
  },
  metadataPointer: {
    extension: "metadataPointer",
    state: { authority: null, metadataAddress: null },
  },
};

function mint(program: string, extensions: unknown[]): ParsedOnChainMintWithInfo {
  const info = create(
    {
      decimals: 6,
      freezeAuthority: null,
      isInitialized: true,
      mintAuthority: null,
      supply: "1000000000000",
      extensions,
    },
    MintAccountInfo,
  );
  return {
    info,
    onChainAcc: {
      data: { parsed: { type: "mint", info }, program, space: 82n },
      executable: false,
      lamports: 1461600n,
      owner: TOKEN_PROGRAM_ID,
      rentEpoch: 0n,
    },
  };
}

describe("getAtaDataLengthForMint", () => {
  it("returns the 165 bytes of a classic token account for an SPL Token mint", () => {
    expect(getAtaDataLengthForMint(mint("spl-token", []))).toBe(165);
  });

  it("returns 170 bytes for a Token-2022 mint without extension (immutable owner only)", () => {
    expect(getAtaDataLengthForMint(mint("spl-token-2022", []))).toBe(170);
  });

  it.each([
    ["transferFeeConfig", 182],
    ["confidentialTransferMint", 469],
    ["nonTransferable", 174],
    ["transferHook", 175],
  ] as const)("returns %s -> %i bytes on top of the immutable owner", (extension, length) => {
    expect(getAtaDataLengthForMint(mint("spl-token-2022", [EXTENSIONS[extension]]))).toBe(length);
  });

  it("ignores a mint extension that adds nothing to token accounts", () => {
    expect(getAtaDataLengthForMint(mint("spl-token-2022", [EXTENSIONS.metadataPointer]))).toBe(170);
  });

  it("adds up the extensions of a mint", () => {
    expect(
      getAtaDataLengthForMint(
        mint("spl-token-2022", [EXTENSIONS.transferFeeConfig, EXTENSIONS.transferHook]),
      ),
    ).toBe(187);
  });
});

describe("findAssociatedTokenAddress", () => {
  const USDC_MINT = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
  const OWNER = new PublicKey("HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM");
  const CLASSIC_ATA = "8fyZ7QVMYNQRv1DMVf3aka8wQx1GR59Jc3MHYp9Sz7pE";
  const ATA_2022 = "7V2Fd2u51pAtG8CsSwEP7kwhauitszoE3NC2USNHovnp";

  it("derives the classic ATA of an owner for a mint", async () => {
    const ata = await findAssociatedTokenAddress(USDC_MINT, OWNER, PARSED_PROGRAMS.SPL_TOKEN);

    expect(ata.toBase58()).toBe(CLASSIC_ATA);
  });

  it("derives the Token-2022 ATA of an owner for a mint", async () => {
    const ata = await findAssociatedTokenAddress(USDC_MINT, OWNER, PARSED_PROGRAMS.SPL_TOKEN_2022);

    expect(ata.toBase58()).toBe(ATA_2022);
  });
});
