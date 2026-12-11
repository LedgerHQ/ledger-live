import {
  deEscalateAccountMeta,
  getExtraAccountMetasDecoder,
  type ExtraAccountMeta,
  type ExtraAccountMetaSeed,
} from "@solana-program/token-2022";
import {
  type AccountMeta,
  AccountRole,
  type Address,
  getAddressDecoder,
  getAddressEncoder,
  getU64Encoder,
} from "@solana/kit";
import { findProgramDerivedAddress } from "../../helpers/pda";
import type { ChainAPI } from ".";

const EXTRA_ACCOUNT_METAS_SEED = new TextEncoder().encode("extra-account-metas");
const EXECUTE_INSTRUCTION_DISCRIMINATOR = Uint8Array.of(105, 37, 101, 197, 75, 251, 102, 26);
const ADDRESS_LENGTH = 32;

type AccountBytesReader = Pick<ChainAPI, "getAccountBytes">;

function addressBytes(value: Address): Uint8Array {
  return Uint8Array.from(getAddressEncoder().encode(value));
}

function executeInstructionData(amount: bigint): Uint8Array {
  const data = new Uint8Array(EXECUTE_INSTRUCTION_DISCRIMINATOR.length + 8);
  data.set(EXECUTE_INSTRUCTION_DISCRIMINATOR, 0);
  data.set(getU64Encoder().encode(amount), EXECUTE_INSTRUCTION_DISCRIMINATOR.length);
  return data;
}

function roleOf(isSigner: boolean, isWritable: boolean): AccountRole {
  if (isSigner) {
    return isWritable ? AccountRole.WRITABLE_SIGNER : AccountRole.READONLY_SIGNER;
  }
  return isWritable ? AccountRole.WRITABLE : AccountRole.READONLY;
}

function previousAddress(previous: readonly Address[], index: number): Address {
  const found = previous[index];
  if (found === undefined) {
    throw new Error("Invalid transfer hook extra account meta: account index out of bounds");
  }
  return found;
}

async function accountSlice(
  api: AccountBytesReader,
  address: Address,
  dataIndex: number,
  length: number,
): Promise<Uint8Array> {
  const data = await api.getAccountBytes(address);
  if (data === null) {
    throw new Error(`Invalid transfer hook extra account meta: account ${address} was not found`);
  }
  if (data.length < dataIndex + length) {
    throw new Error("Invalid transfer hook extra account meta: account data is too small");
  }
  return data.slice(dataIndex, dataIndex + length);
}

async function resolveSeed(
  seed: ExtraAccountMetaSeed,
  previous: readonly Address[],
  instructionData: Uint8Array,
  api: AccountBytesReader,
): Promise<Uint8Array> {
  switch (seed.__kind) {
    case "Literal":
      return Uint8Array.from(seed.bytes);
    case "InstructionData":
      if (instructionData.length < seed.index + seed.length) {
        throw new Error("Invalid transfer hook extra account meta: instruction data is too small");
      }
      return instructionData.slice(seed.index, seed.index + seed.length);
    case "AccountKey":
      return addressBytes(previousAddress(previous, seed.index));
    case "AccountData":
      return accountSlice(
        api,
        previousAddress(previous, seed.accountIndex),
        seed.dataIndex,
        seed.length,
      );
  }
}

async function resolveSeeds(
  seeds: readonly ExtraAccountMetaSeed[],
  previous: readonly Address[],
  instructionData: Uint8Array,
  api: AccountBytesReader,
): Promise<Uint8Array[]> {
  return Promise.all(seeds.map(seed => resolveSeed(seed, previous, instructionData, api)));
}

async function resolveAddress(
  { config }: ExtraAccountMeta,
  previous: readonly Address[],
  instructionData: Uint8Array,
  hookProgram: Address,
  api: AccountBytesReader,
): Promise<Address> {
  switch (config.__kind) {
    case "Literal":
      return config.address;
    case "PubkeyData": {
      const { pubkeyData } = config;
      if (pubkeyData.__kind === "InstructionData") {
        if (instructionData.length < pubkeyData.index + ADDRESS_LENGTH) {
          throw new Error(
            "Invalid transfer hook extra account meta: instruction data is too small",
          );
        }
        return getAddressDecoder().decode(instructionData, pubkeyData.index);
      }
      const bytes = await accountSlice(
        api,
        previousAddress(previous, pubkeyData.accountIndex),
        pubkeyData.dataIndex,
        ADDRESS_LENGTH,
      );
      return getAddressDecoder().decode(bytes);
    }
    case "ProgramPda":
      return findProgramDerivedAddress({
        programAddress: hookProgram,
        seeds: await resolveSeeds(config.seeds, previous, instructionData, api),
      });
    case "AccountPda":
      return findProgramDerivedAddress({
        programAddress: previousAddress(previous, config.accountIndex),
        seeds: await resolveSeeds(config.seeds, previous, instructionData, api),
      });
  }
}

export async function resolveTransferHookAccounts(
  api: AccountBytesReader,
  {
    hookProgram,
    source,
    mint,
    destination,
    owner,
    amount,
  }: {
    hookProgram: Address;
    source: Address;
    mint: Address;
    destination: Address;
    owner: Address;
    amount: bigint;
  },
): Promise<AccountMeta<Address>[]> {
  const validationAccount = findProgramDerivedAddress({
    programAddress: hookProgram,
    seeds: [EXTRA_ACCOUNT_METAS_SEED, addressBytes(mint)],
  });
  const validationData = await api.getAccountBytes(validationAccount);
  if (validationData === null) {
    return [];
  }

  const instructionData = executeInstructionData(amount);
  const baseMetas: AccountMeta<Address>[] = [
    source,
    mint,
    destination,
    owner,
    validationAccount,
  ].map(address => ({ address, role: AccountRole.READONLY }));
  const previous = baseMetas.map(({ address }) => address);
  const resolved: AccountMeta<Address>[] = [];

  for (const extraMeta of getExtraAccountMetasDecoder().decode(validationData)) {
    const address = await resolveAddress(extraMeta, previous, instructionData, hookProgram, api);
    resolved.push(
      deEscalateAccountMeta({ address, role: roleOf(extraMeta.isSigner, extraMeta.isWritable) }, [
        ...baseMetas,
        ...resolved,
      ]),
    );
    previous.push(address);
  }

  return [
    ...resolved,
    { address: hookProgram, role: AccountRole.READONLY },
    { address: validationAccount, role: AccountRole.READONLY },
  ];
}
