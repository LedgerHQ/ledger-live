import {
  getAdvanceNonceAccountInstruction,
  getTransferSolInstruction,
  SYSTEM_PROGRAM_ADDRESS,
} from "@solana-program/system";
import {
  address as toAddress,
  createNoopSigner,
  generateKeyPairSigner,
  type Instruction,
  signTransaction,
} from "@solana/kit";
import {
  compileUnsignedTransaction,
  decodeMessage,
  decodeTransaction,
  serializeTransaction,
} from "../../network/chain/transaction";

const V0_PREFIX = 0x80;

export function transferInstruction(from: string, to: string, lamports: bigint): Instruction {
  return getTransferSolInstruction({
    source: createNoopSigner(toAddress(from)),
    destination: toAddress(to),
    amount: lamports,
  });
}

export function legacyTransactionBytes({
  payer,
  blockhash,
  instructions = [],
}: {
  payer: string;
  blockhash: string;
  instructions?: Instruction[];
}): Uint8Array {
  return serializeTransaction(compileUnsignedTransaction({ payer, blockhash, instructions }));
}

export function toV0(legacy: Uint8Array): Uint8Array {
  const signatureSectionLength = 1 + 64 * legacy[0];
  return Uint8Array.from([
    ...legacy.subarray(0, signatureSectionLength),
    V0_PREFIX,
    ...legacy.subarray(signatureSectionLength),
    0,
  ]);
}

async function signedBase64(bytes: Uint8Array, keyPair: CryptoKeyPair): Promise<string> {
  const signed = await signTransaction([keyPair], decodeTransaction(bytes));
  return Buffer.from(serializeTransaction(signed)).toString("base64");
}

export async function signedV0TransferBase64(blockhash: string): Promise<string> {
  const payer = await generateKeyPairSigner();
  const legacy = legacyTransactionBytes({
    payer: payer.address,
    blockhash,
    instructions: [transferInstruction(payer.address, SYSTEM_PROGRAM_ADDRESS, 1n)],
  });
  return signedBase64(toV0(legacy), payer.keyPair);
}

export async function signedDurableNonceTransferBase64(nonceValue: string): Promise<string> {
  const payer = await generateKeyPairSigner();
  const nonceAccount = await generateKeyPairSigner();
  const legacy = legacyTransactionBytes({
    payer: payer.address,
    blockhash: nonceValue,
    instructions: [
      getAdvanceNonceAccountInstruction({
        nonceAccount: nonceAccount.address,
        nonceAuthority: payer,
      }),
      transferInstruction(payer.address, SYSTEM_PROGRAM_ADDRESS, 1n),
    ],
  });
  return signedBase64(legacy, payer.keyPair);
}

export function decodedInstructions(bytes: Uint8Array): Array<{
  programAddress: string;
  data: Uint8Array;
}> {
  const message = decodeMessage(decodeTransaction(bytes));
  if (message.version === 1) {
    throw new Error("v1 messages are not decoded by this helper");
  }
  return message.instructions.map(({ programAddressIndex, data }) => ({
    programAddress: message.staticAccounts[programAddressIndex],
    data: Uint8Array.from(data ?? []),
  }));
}
