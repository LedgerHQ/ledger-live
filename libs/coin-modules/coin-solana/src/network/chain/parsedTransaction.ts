export type SignatureInfo = {
  signature: string;
  slot: number;
  err: unknown;
  memo: string | null;
  blockTime?: number | null;
  confirmationStatus?: "processed" | "confirmed" | "finalized";
};

export type SignaturesOptions = {
  limit?: number;
  before?: string;
  until?: string;
  minContextSlot?: number;
};

export type TokenBalance = {
  accountIndex: number;
  mint: string;
  owner?: string;
  programId?: string;
  uiTokenAmount: {
    amount: string;
    decimals: number;
    uiAmount: number | null;
    uiAmountString?: string;
  };
};

export type ParsedTransactionMeta = {
  err: unknown;
  fee: number;
  preBalances: number[];
  postBalances: number[];
  preTokenBalances?: TokenBalance[] | null;
  postTokenBalances?: TokenBalance[] | null;
};

export type ParsedTransaction = {
  meta: ParsedTransactionMeta | null;
  transaction: {
    signatures: string[];
    message: {
      accountKeys: Array<{ pubkey: string }>;
      recentBlockhash: string;
      instructions: Array<{ programId: string; program?: string; parsed?: unknown }>;
    };
  };
};
