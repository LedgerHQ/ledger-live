import type {
  TonAddressBook,
  TonFee,
  TonJettonTransfer,
  TonJettonWallet,
  TonResponseAccountInfo,
  TonResponseEstimateFee,
  TonResponseMessage,
  TonResponseWalletInfo,
  TonTransaction,
  TonTransactionsList,
} from "../bridge/bridgeHelpers/api.types";

export type {
  TonAddressBook,
  TonFee,
  TonJettonTransfer,
  TonJettonWallet,
  TonResponseAccountInfo,
  TonResponseEstimateFee,
  TonResponseMessage,
  TonResponseWalletInfo,
  TonTransaction,
  TonTransactionsList,
};

export type TonMasterchainBlock = {
  seqno: number;
  root_hash: string;
  gen_utime: string;
};

export type TonResponseMasterchainInfo = {
  last: TonMasterchainBlock;
};

export type TonResponseBlocks = {
  blocks: TonMasterchainBlock[];
};

export type TonJettonTransfersList = {
  jetton_transfers: TonJettonTransfer[];
  address_book: TonAddressBook;
};

export type TonResponseJettonWallets = {
  jetton_wallets: TonJettonWallet[];
};

export type TonTraceNode = {
  tx_hash: string;
  in_msg_hash: string;
  children?: TonTraceNode[];
};

export type TonTraceTransaction = Pick<
  TonTransaction,
  "account" | "hash" | "lt" | "now" | "mc_block_seqno" | "description" | "in_msg"
>;

export type TonTrace = {
  trace_id: string;
  is_incomplete: boolean;
  trace: TonTraceNode;
  transactions: Record<string, TonTraceTransaction>;
};

export type TonResponseTraces = {
  traces: TonTrace[];
};

/** Both `utime` bounds are inclusive. */
export type TonHistoryWindow = {
  startUtime?: number | undefined;
  endUtime?: number | undefined;
  limit: number;
  sort: "asc" | "desc";
};
