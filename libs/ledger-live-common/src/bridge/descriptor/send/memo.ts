type MemoApplicationFn = (
  memoValue: string | number | undefined,
  memoType: string | undefined,
  currentTransaction: Record<string, unknown>,
) => Record<string, unknown>;

type SendRecipientPatchInput = Readonly<{
  address?: string;
  memo?: Readonly<{ value: string; type?: string }>;
  destinationTag?: string;
}>;

type MemoPatchInput = string | number | null | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const COSMOS_MEMO_KIND = "text";

export function cosmosMemoPatch(value: MemoPatchInput): {
  memoType: string | null;
  memoValue: string | undefined;
} {
  const memoValue =
    value === undefined || value === null || value === "" ? undefined : String(value);
  return { memoType: memoValue ? COSMOS_MEMO_KIND : null, memoValue };
}

const STACKS_MEMO_KIND = "memo";

// Stacks keeps `memo` for its legacy bridge (the `config_stacks_generic_bridge` fallback), while the
// generic bridge only reads `memoType`/`memoValue`, so every Stacks memo site sets all three.
export function stacksMemoPatch(value: MemoPatchInput): {
  memo: string | undefined;
  memoType: string | null;
  memoValue: string | undefined;
} {
  const memo = value === undefined || value === null || value === "" ? undefined : String(value);
  return { memo, memoType: memo ? STACKS_MEMO_KIND : null, memoValue: memo };
}

const ALGORAND_MEMO_KIND = "note";

// Algorand keeps `memo` for its legacy bridge, while the generic bridge only reads `memoType`/`memoValue`.
export function algorandMemoPatch(value: MemoPatchInput): {
  memo: string | undefined;
  memoType: string | null;
  memoValue: string | undefined;
} {
  const memo = value === undefined || value === null || value === "" ? undefined : String(value);
  return { memo, memoType: memo ? ALGORAND_MEMO_KIND : null, memoValue: memo };
}

const memoApplicationRegistry: Record<string, MemoApplicationFn> = {
  // Inlined like every other entry: `TEXT` mirrors `families/solana/transactions`.
  solana: memo => ({
    memoType: "TEXT",
    memoValue: memo === undefined ? "" : String(memo),
  }),
  // Authoritative Casper memo patch — all Casper UI sites must produce the same cleared state.
  casper: memo =>
    memo !== undefined
      ? { transferId: memo, memoType: "transferId", memoValue: memo }
      : { transferId: undefined, memoType: "transferId", memoValue: undefined },
  hedera: memo => ({ memoType: "string", memoValue: memo }),
  xrp: memo => {
    if (typeof memo === "number") return { tag: memo };
    if (typeof memo === "string") return { tag: Number(memo) };
    return { tag: undefined };
  },
  stellar: (memo, type) => ({ memoValue: memo, memoType: type }),
  cosmos: memo => cosmosMemoPatch(memo),
  stacks: memo => stacksMemoPatch(memo),
  algorand: memo => algorandMemoPatch(memo),
  ton: (memo, _type, transaction) => {
    const currentComment = isRecord(transaction.comment) ? transaction.comment : {};
    return {
      comment: {
        ...currentComment,
        // ton stores the memo as a required string, so a cleared memo is "" and never undefined
        text: String(memo ?? ""),
      },
    };
  },
};

export function applyMemoToTransaction(
  family: string,
  memoValue: string | number | undefined,
  memoTypeOrTransaction?: string | Record<string, unknown> | null,
  currentTransaction?: Record<string, unknown>,
): Record<string, unknown> {
  const memoType =
    memoTypeOrTransaction === undefined || typeof memoTypeOrTransaction === "string"
      ? memoTypeOrTransaction
      : undefined;

  const transaction = isRecord(memoTypeOrTransaction)
    ? memoTypeOrTransaction
    : (currentTransaction ?? {});

  const value = memoValue === "" ? undefined : memoValue;

  const applyFn = memoApplicationRegistry[family];
  if (!applyFn) {
    return { memo: value };
  }
  return applyFn(value, memoType, transaction);
}

export function buildRecipientTransactionPatch(
  transaction: Record<string, unknown> & { family: string },
  recipient: SendRecipientPatchInput,
): Record<string, unknown> {
  const patch: Record<string, unknown> = { recipient: recipient.address };

  if (recipient.memo !== undefined) {
    Object.assign(
      patch,
      applyMemoToTransaction(
        transaction.family,
        recipient.memo.value,
        recipient.memo.type,
        transaction,
      ),
    );
  }

  if (recipient.destinationTag !== undefined) {
    const trimmedDestinationTag = recipient.destinationTag.trim();
    if (trimmedDestinationTag === "") {
      Object.assign(patch, applyMemoToTransaction(transaction.family, undefined, transaction));
    } else {
      const parsedTag = Number(trimmedDestinationTag);
      if (Number.isFinite(parsedTag)) {
        Object.assign(patch, applyMemoToTransaction(transaction.family, parsedTag, transaction));
      }
    }
  }

  return patch;
}
