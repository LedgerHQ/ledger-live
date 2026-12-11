import {
  type Address,
  type Blockhash,
  address as toAddress,
  getCompiledTransactionMessageEncoder,
  getTransactionEncoder,
  type Instruction,
  isSignerRole,
  isWritableRole,
  type Transaction,
  type TransactionMessageBytes,
} from "@solana/kit";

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
