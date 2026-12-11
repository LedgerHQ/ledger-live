import {
  type Address,
  type Blockhash,
  address as toAddress,
  type CompiledTransactionMessage,
  type CompiledTransactionMessageWithLifetime,
  getCompiledTransactionMessageDecoder,
  getCompiledTransactionMessageEncoder,
  getTransactionDecoder,
  getTransactionEncoder,
  type Instruction,
  isSignerRole,
  isWritableRole,
  type SignatureBytes,
  type Transaction,
  type TransactionMessageBytes,
} from "@solana/kit";

type DecodedMessage = CompiledTransactionMessage & CompiledTransactionMessageWithLifetime;

type CompileParams = {
  payer: string;
  blockhash: string;
  instructions: readonly Instruction[];
};

type KeyMeta = { isSigner: boolean; isWritable: boolean };

// Accounts keep the order in which the instructions first mention them, the program of an
// instruction before its accounts, as web3.js did. Kit's own compiler sorts them by address instead,
// which would change the bytes of every transaction we sign.
function collectAccounts(payer: Address, instructions: readonly Instruction[]) {
  const metas = new Map<Address, KeyMeta>([[payer, { isSigner: true, isWritable: true }]]);
  const upsert = (account: Address, isSigner: boolean, isWritable: boolean) => {
    const known = metas.get(account);
    metas.set(account, {
      isSigner: (known?.isSigner ?? false) || isSigner,
      isWritable: (known?.isWritable ?? false) || isWritable,
    });
  };

  for (const { programAddress, accounts = [] } of instructions) {
    upsert(programAddress, false, false);
    for (const { address, role } of accounts) {
      upsert(address, isSignerRole(role), isWritableRole(role));
    }
  }

  const entries = [...metas.entries()];
  const matching = (isSigner: boolean, isWritable: boolean) =>
    entries.filter(([, meta]) => meta.isSigner === isSigner && meta.isWritable === isWritable);
  return {
    writableSigners: matching(true, true),
    readonlySigners: matching(true, false),
    writableNonSigners: matching(false, true),
    readonlyNonSigners: matching(false, false),
  };
}

export function compileUnsignedTransaction({
  payer,
  blockhash,
  instructions,
}: CompileParams): Transaction {
  const { writableSigners, readonlySigners, writableNonSigners, readonlyNonSigners } =
    collectAccounts(toAddress(payer), instructions);
  const signers = [...writableSigners, ...readonlySigners].map(([account]) => account);
  const staticAccounts = [
    ...signers,
    ...[...writableNonSigners, ...readonlyNonSigners].map(([account]) => account),
  ];
  const indexOf = (account: Address) => staticAccounts.indexOf(account);

  const messageBytes = getCompiledTransactionMessageEncoder().encode({
    version: "legacy",
    header: {
      numSignerAccounts: signers.length,
      numReadonlySignerAccounts: readonlySigners.length,
      numReadonlyNonSignerAccounts: readonlyNonSigners.length,
    },
    staticAccounts,
    lifetimeToken: blockhash as Blockhash,
    instructions: instructions.map(({ programAddress, accounts = [], data }) => ({
      programAddressIndex: indexOf(programAddress),
      accountIndices: accounts.map(({ address }) => indexOf(address)),
      ...(data !== undefined && { data }),
    })),
  });

  return {
    messageBytes: Uint8Array.from(messageBytes) as unknown as TransactionMessageBytes,
    signatures: Object.fromEntries(signers.map(signer => [signer, null])),
  };
}

export function serializeTransaction(transaction: Transaction): Uint8Array {
  return Uint8Array.from(getTransactionEncoder().encode(transaction));
}

export function decodeTransaction(bytes: Uint8Array): Transaction {
  const transaction = getTransactionDecoder().decode(bytes);
  decodeMessage(transaction);
  return transaction;
}

export function decodeMessage(transaction: Transaction): DecodedMessage {
  return getCompiledTransactionMessageDecoder().decode(transaction.messageBytes);
}

export function getFirstInstruction(
  transaction: Transaction,
): { programAddress: string; data: Uint8Array | undefined } | undefined {
  const message = decodeMessage(transaction);
  if (message.version === 1) {
    const [header] = message.instructionHeaders;
    const [payload] = message.instructionPayloads;
    return (
      header && {
        programAddress: message.staticAccounts[header.programAccountIndex],
        data: Uint8Array.from(payload.instructionData),
      }
    );
  }
  const [first] = message.instructions;
  return (
    first && {
      programAddress: message.staticAccounts[first.programAddressIndex],
      data: first.data && Uint8Array.from(first.data),
    }
  );
}

export function getRecentBlockhash(transaction: Transaction): string {
  return decodeMessage(transaction).lifetimeToken;
}

export function withRecentBlockhash(transaction: Transaction, blockhash: string): Transaction {
  const messageBytes = getCompiledTransactionMessageEncoder().encode({
    ...decodeMessage(transaction),
    lifetimeToken: blockhash as Blockhash,
  });
  return {
    ...transaction,
    messageBytes: Uint8Array.from(messageBytes) as unknown as TransactionMessageBytes,
  };
}

export function withSignature(
  transaction: Transaction,
  signer: string,
  signature: Uint8Array,
): Transaction {
  if (signature.byteLength !== SIGNATURE_LENGTH) {
    throw new Error("Signature must be 64 bytes long");
  }
  if (!(signer in transaction.signatures)) {
    throw new Error(
      `Can not add signature; \`${signer}\` is not required to sign this transaction`,
    );
  }
  return {
    ...transaction,
    signatures: { ...transaction.signatures, [signer]: signature as SignatureBytes },
  };
}

const SIGNATURE_LENGTH = 64;

export function signatureBytes(transaction: Transaction): Uint8Array[] {
  return Object.values(transaction.signatures).map(
    signature => signature ?? new Uint8Array(SIGNATURE_LENGTH),
  );
}

export function getRequiredSigners(transaction: Transaction): string[] {
  return Object.keys(transaction.signatures);
}

export function getFirstStaticAccount(transaction: Transaction): string | undefined {
  return decodeMessage(transaction).staticAccounts[0];
}
