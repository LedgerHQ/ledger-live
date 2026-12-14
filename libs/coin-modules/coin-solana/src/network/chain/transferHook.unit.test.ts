import { getExtraAccountMetasEncoder } from "@solana-program/token-2022";
import {
  AccountRole,
  address as toAddress,
  getAddressDecoder,
  getAddressEncoder,
  getU64Encoder,
  type Address,
} from "@solana/kit";
import { findProgramDerivedAddress } from "../../helpers/pda";
import { resolveTransferHookAccounts } from "./transferHook";

const OWNER = toAddress("5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG");
const MINT = toAddress("7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs");
const SOURCE = toAddress("Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr");
const DESTINATION = toAddress("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
const HOOK_PROGRAM = toAddress("4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg");
const EXTRA_ACCOUNT = toAddress("3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE");
const AMOUNT = 1000n;

const SOURCE_DATA = Uint8Array.from({ length: 165 }, (_, index) => index % 251);
const addressBytes = (value: Address) => Uint8Array.from(getAddressEncoder().encode(value));
const encoder = new TextEncoder();

const validationAccount = findProgramDerivedAddress({
  programAddress: HOOK_PROGRAM,
  seeds: [encoder.encode("extra-account-metas"), addressBytes(MINT)],
});

const validationData = Uint8Array.from(
  getExtraAccountMetasEncoder().encode([
    { config: { __kind: "Literal", address: EXTRA_ACCOUNT }, isSigner: false, isWritable: true },
    {
      config: {
        __kind: "ProgramPda",
        seeds: [
          { __kind: "Literal", bytes: encoder.encode("seed") },
          { __kind: "AccountKey", index: 0 },
          { __kind: "InstructionData", index: 8, length: 8 },
        ],
      },
      isSigner: false,
      isWritable: false,
    },
    {
      config: {
        __kind: "AccountPda",
        accountIndex: 3,
        seeds: [{ __kind: "AccountData", accountIndex: 0, dataIndex: 32, length: 32 }],
      },
      isSigner: true,
      isWritable: true,
    },
    {
      config: {
        __kind: "PubkeyData",
        pubkeyData: { __kind: "AccountData", accountIndex: 0, dataIndex: 32 },
      },
      isSigner: false,
      isWritable: false,
    },
    { config: { __kind: "Literal", address: OWNER }, isSigner: true, isWritable: true },
  ]),
);

const readerOf = (accounts: Array<[Address, Uint8Array]>) => {
  const bytesByAddress = new Map(accounts);
  return {
    getAccountBytes: async (address: string) => {
      return bytesByAddress.get(address as Address) ?? null;
    },
  };
};

const resolve = (accounts: Array<[Address, Uint8Array]>) => {
  return resolveTransferHookAccounts(readerOf(accounts), {
    hookProgram: HOOK_PROGRAM,
    source: SOURCE,
    mint: MINT,
    destination: DESTINATION,
    owner: OWNER,
    amount: AMOUNT,
  });
};

describe("resolveTransferHookAccounts", () => {
  it("resolves no account when the mint has no validation account", async () => {
    expect(await resolve([])).toEqual([]);
  });

  it("resolves each kind of extra account meta, then appends the hook program and its validation account", async () => {
    const amountBytes = Uint8Array.from(getU64Encoder().encode(AMOUNT));
    const sourceSlice = SOURCE_DATA.slice(32, 64);
    const programPda = findProgramDerivedAddress({
      programAddress: HOOK_PROGRAM,
      seeds: [encoder.encode("seed"), addressBytes(SOURCE), amountBytes],
    });
    const accountPda = findProgramDerivedAddress({
      programAddress: OWNER,
      seeds: [sourceSlice],
    });

    const accounts = await resolve([
      [validationAccount, validationData],
      [SOURCE, SOURCE_DATA],
    ]);

    expect(accounts).toEqual([
      { address: EXTRA_ACCOUNT, role: AccountRole.WRITABLE },
      { address: programPda, role: AccountRole.READONLY },
      { address: accountPda, role: AccountRole.WRITABLE_SIGNER },
      { address: getAddressDecoder().decode(sourceSlice), role: AccountRole.READONLY },
      { address: OWNER, role: AccountRole.READONLY },
      { address: HOOK_PROGRAM, role: AccountRole.READONLY },
      { address: validationAccount, role: AccountRole.READONLY },
    ]);
  });

  it("refuses an extra account meta that reads an account the node does not have", async () => {
    await expect(resolve([[validationAccount, validationData]])).rejects.toThrow(
      `Invalid transfer hook extra account meta: account ${SOURCE} was not found`,
    );
  });
});
