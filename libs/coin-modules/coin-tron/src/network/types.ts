import { TrongridTxType } from "../types";

/**
 * TronProtocol Account datamodel.
 * Beware as `address` property is NOT base58 encoded.
 */
export type AccountTronAPI = {
  // Be careful as the address in NOT base58 encoded
  address: string;
  account_name?: string;
  balance?: number;
  account_resource?: {
    delegated_frozenV2_balance_for_energy?: number;
    frozen_balance_for_energy?: {
      frozen_balance: number;
      expire_time: number;
    };
  };
  delegated_frozenV2_balance_for_bandwidth?: number;
  frozen?: {
    frozen_balance: number;
    expire_time: number;
  }[];
  frozenV2?: {
    type?: "ENERGY" | "TRON_POWER" | string;
    amount?: number;
  }[];
  latest_withdraw_time?: number;
  unfrozenV2?: {
    type?: "ENERGY" | string;
    unfreeze_amount: number;
    unfreeze_expire_time: number;
  }[];
  votes?: {
    vote_address: string;
    vote_count: number;
  }[];
  // TRC10
  assetV2?: {
    key: string;
    value: number;
  }[];
  trc20: Record<string, string>[];
};

export type TransactionResponseTronAPI<T> = {
  data: T[];
  success: boolean;
  meta: {
    at: number;
    page_size: number;
    links?: {
      next: string;
    };
  };
};

//-- TRANSACTION
export type TransactionTronAPI<T = TransactionContract> = {
  ret: Ret[];
  signature: string[];
  txID: string;
  tx_id?: string; // Not found in request to TronGrid...
  net_usage: number;
  raw_data_hex: string;
  net_fee: number;
  energy_usage: number;
  block_timestamp: number;
  blockNumber?: number;
  energy_fee: number;
  energy_usage_total: number;
  unfreeze_amount?: number;
  withdraw_amount?: number;
  raw_data: TransactionRawData<T>;
  internal_transactions: any[];
};

type Ret = {
  contractRet: string;
  fee?: number;
};

type TransactionRawData<T> = {
  contract: Contract<T>[];
  ref_block_bytes: string;
  ref_block_hash: string;
  expiration: number;
  timestamp?: number;
  fee_limit?: number;
  data?: string;
};

type Contract<T> = {
  parameter: {
    value: T;
    type_url: string;
  };
  type: TrongridTxType;
};

type Vote = {
  vote_address: string;
  vote_count: number;
};

type TransactionContract = {
  owner_address: string;
  votes?: Vote[];
  resource?: any;
  frozen_balance?: number;
  amount?: number;
  to_address?: string;
  data?: string;
  contract_address?: string;
  asset_name?: string;
  frozen_duration?: number;
  resource_type?: "BANDWIDTH" | "ENERGY";
  resource_value?: number;
  quant?: number;
  receiver_address?: string;
  unfreeze_balance?: number;
  balance?: number;
  /** TRX (sun) a smart contract call sends to the called contract. */
  call_value?: number;
  /** TRC10 amount a smart contract call or creation sends to the contract, of token `token_id`. */
  call_token_value?: number;
  token_id?: number;
  /** The contract a `CreateSmartContract` deploys; `call_value` is the TRX it is endowed with. */
  new_contract?: { call_value?: number };
};

//-- Transaction details
/**
 * A single event emitted by a smart contract during a transaction.
 * `address` is the emitting contract: it is the only place the token contract shows up for a
 * transfer that no `TriggerSmartContract` parameter describes (a constructor mint, for instance).
 */
export type TransactionLogAPI = {
  /** Emitting contract, as a 20-byte hex address — without TRON's `41` prefix, EVM-style. */
  address: string;
  topics: string[];
  data?: string;
};

/**
 * A value transfer or call made by a contract while executing a transaction (CALL, CREATE,
 * SELFDESTRUCT). The transaction's own `call_value` is not listed here: only what the contracts
 * moved on their own.
 */
export type InternalTransactionAPI = {
  hash: string;
  /** `41`-prefixed hex address of the contract that made the call. */
  caller_address: string;
  /** `41`-prefixed hex address that received the call and its value. */
  transferTo_address: string;
  /**
   * The values moved by the call: TRX in sun when `tokenId` is absent, otherwise an amount of the
   * TRC10 token `tokenId`. An empty `{}` entry is a call that moved nothing.
   */
  callValueInfo?: { callValue?: number; tokenId?: string }[];
  /** Hex-encoded kind of the call: "call", "create", "suicide"… */
  note?: string;
  /** Set when the call was reverted: nothing it moved is effective. */
  rejected?: boolean;
};

/**
 * An entry of TronGrid's `/v1/accounts/{address}/internal-transactions`: a value a contract moved
 * to or from the account inside a transaction (`tx_id`), which the account's other endpoints never
 * list. It has no block number, so only the parent transaction's receipt says what it moved; an
 * entry with no `call_value` moved nothing and is not read.
 */
export type AccountInternalTransactionAPI = {
  internal_tx_id: string;
  tx_id: string;
  /** `41`-prefixed hex address. */
  from_address: string;
  /** `41`-prefixed hex address. */
  to_address: string;
  block_timestamp: number;
  data?: {
    note?: string;
    rejected?: boolean;
    /** `_` is TRX in sun; any other key is a TRC10 token id. */
    call_value?: Record<string, number>;
  };
};

export type TransactionInfoTronAPI = {
  id: string;
  fee?: number;
  blockNumber?: number;
  blockTimeStamp?: number;
  contractResult?: string[];
  /** `41`-prefixed hex address of the contract created by, or called by, the transaction. */
  contract_address?: string;
  log?: TransactionLogAPI[];
  internal_transactions?: InternalTransactionAPI[];
  receipt?: {
    net_usage?: number;
    net_fee?: number;
    result?: string;
  };
};

export type TransactionInfoByBlockNumAPI = TransactionInfoTronAPI;

export function isTransactionTronAPI(tx: unknown): tx is TransactionTronAPI {
  return (tx as TransactionTronAPI).txID !== undefined;
}

//-- TRC20
export type Trc20API = {
  transaction_id: string;
  token_info: TokenInfo;
  block_timestamp: number;
  from: string;
  to: string;
  detail: TransactionTronAPI<Trc20Contract>;
  type: "Approval" | "Transfer";
  value?: string;
};

type TokenInfo = {
  symbol: string;
  address?: string;
  decimals: number;
  name: string;
};

type Trc20Contract = {
  data: string;
  owner_address: string;
  contract_address: string;
};

//-- Malformed?
export type MalformedTransactionTronAPI = {
  internal_tx_id: string;
  data: {
    note: string;
    rejected: boolean;
    call_value: {
      _: number;
    };
  };
  block_timestamp: number;
  to_address: string;
  tx_id: string;
  from_address: string;
};

export type Block = {
  height: number;
  hash: string;
  time?: Date;
};

export type BlockHeaderRawData = {
  number: number;
  txTrieRoot: string;
  witness_address: string;
  parentHash: string;
  version?: number;
  timestamp?: number;
};

export type BlockHeaderAPI = {
  raw_data: BlockHeaderRawData;
  witness_signature: string;
};

export type BlockTransactionAPI = Pick<TransactionTronAPI, "txID" | "raw_data" | "raw_data_hex"> &
  Partial<Pick<TransactionTronAPI, "signature" | "ret">>;

export type BlockWithTransactionsAPI = {
  blockID: string;
  block_header: BlockHeaderAPI;
  transactions?: BlockTransactionAPI[];
};

export function isMalformedTransactionTronAPI(
  tx: TransactionTronAPI | MalformedTransactionTronAPI,
): tx is MalformedTransactionTronAPI {
  return (
    (tx as MalformedTransactionTronAPI).internal_tx_id !== undefined ||
    (tx as MalformedTransactionTronAPI).tx_id !== undefined
  );
}

//-- Chain parameters
export type ChainParameterEntryAPI = {
  key: string;
  value?: number;
};

export type ChainParametersAPI = {
  chainParameter: ChainParameterEntryAPI[];
};

export type ChainParameters = {
  energyFee: number;
  transactionFee: number;
  createAccountFee: number;
  createNewAccountFeeInSystemContract: number;
  // Flat fee burned when a transaction carries a memo (`raw_data.data`), regardless of contract type
  // (TIP-387). 0 on chains that predate the feature.
  memoFee: number;
};

//-- Trigger constant contract
export type TriggerConstantContractParams = {
  ownerAddress: string;
  contractAddress: string;
  functionSelector: string;
  parameter: string;
};

export type TriggerConstantContractResponse = {
  energy_used?: number;
  energy_penalty?: number;
  constant_result?: string[];
  result?: {
    result?: boolean;
    code?: string;
    message?: string;
  };
  transaction?: {
    ret?: { ret?: string }[];
    raw_data?: { expiration?: number };
  };
};
