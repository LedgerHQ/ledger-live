import type {
  Account,
  AccountRaw,
  Operation,
  OperationRaw,
  TransactionCommon,
  TransactionCommonRaw,
  TransactionStatusCommon,
  TransactionStatusCommonRaw,
} from "@ledgerhq/types-live";
import { types as TyphonTypes } from "@stricahq/typhonjs";
import type BigNumber from "bignumber.js";
import type { VoteTarget } from "./logic/voteTarget";

export enum PaymentChain {
  external = 0,
  internal = 1,
}

export enum StakeChain {
  stake = 2,
}

export enum NetworkId {
  testnet = 0,
  mainnet = 1,
}

// Bump to replay every account from block 0, e.g. once the explorer returns outputs[].index, or
// when stored operations need reclassifying. Sends wait for the replay (see `isUtxoModelCurrent`).
export const CARDANO_UTXO_MODEL_VERSION = 3;

export type BipPath = {
  purpose: number;
  coin: number;
  account: number;
  chain: PaymentChain | StakeChain;
  index: number;
};

export type BipPathRaw = {
  purpose: number;
  coin: number;
  account: number;
  chain: PaymentChain | StakeChain;
  index: number;
};

export type Token = {
  assetName: string;
  policyId: string;
  amount: BigNumber;
};

export type TokenRaw = {
  assetName: string;
  policyId: string;
  amount: string;
};

export type PaymentKeyPath = {
  key: string;
  path: BipPath;
};

export type PaymentCredential = {
  isUsed: boolean;
  key: string;
  path: BipPath;
};

export type PaymentCredentialRaw = {
  isUsed: boolean;
  key: string;
  path: BipPathRaw;
};

export type StakeCredential = {
  key: string;
  path: BipPath;
};

export type CardanoOutput = {
  hash: string;
  index: number;
  address: string;
  amount: BigNumber;
  tokens: Array<Token>;
  paymentCredential: {
    key: string;
    path: BipPath;
  };
};

export type CardanoOutputRaw = {
  hash: string;
  index: number;
  address: string;
  amount: string;
  tokens: Array<TokenRaw>;
  paymentCredential: {
    key: string;
    path: BipPath;
  };
};

export type ProtocolParams = {
  minFeeA: string;
  minFeeB: string;
  stakeKeyDeposit: string;
  lovelacePerUtxoWord: string;
  collateralPercent: string;
  priceSteps: string;
  priceMem: string;
  maxTxSize: string;
  maxValueSize: string;
  utxoCostPerByte: string;
  minFeeRefScriptCostPerByte: string;
  languageView: TyphonTypes.LanguageView;
};

export type ProtocolParamsRaw = {
  minFeeA: string;
  minFeeB: string;
  stakeKeyDeposit: string;
  lovelacePerUtxoWord: string;
  collateralPercent: string;
  priceSteps: string;
  priceMem: string;
  maxTxSize: string;
  maxValueSize: string;
  utxoCostPerByte: string;
  minFeeRefScriptCostPerByte: string;
  // TyphonTypes.LanguageView is already a raw type
  languageView: TyphonTypes.LanguageView;
};

export type CardanoDelegation = {
  status: boolean;
  deposit: string;
  poolId: string | undefined;
  ticker: string | undefined;
  name: string | undefined;
  dRepHex: string | undefined;
  /** Registered name of the delegated DRep, from the delegation endpoint. */
  dRepName?: string;
  /** Absent when retirement is unknown: no DRep, or the DRep lookup failed. */
  dRepRetired?: boolean;
  /** ISO date of the delegated DRep's latest registration. Absent when unknown. */
  dRepRegisteredAt?: string;
  rewards: BigNumber;
};

export type CardanoDelegationRaw = {
  status: boolean;
  deposit: string;
  poolId: string | undefined;
  ticker: string | undefined;
  name: string | undefined;
  dRepHex: string | undefined;
  dRepName?: string;
  dRepRetired?: boolean;
  dRepRegisteredAt?: string;
  rewards: string;
};

/**
 * Cardano account resources
 */
export type CardanoResources = {
  externalCredentials: Array<PaymentCredential>;
  internalCredentials: Array<PaymentCredential>;
  delegation: CardanoDelegation | undefined;
  utxos: Array<CardanoOutput>;
  protocolParams: ProtocolParams;
  utxoModelVersion?: number;
};

/**
 * Cardano account resources from raw JSON
 */
export type CardanoResourcesRaw = {
  externalCredentials: Array<PaymentCredentialRaw>;
  internalCredentials: Array<PaymentCredentialRaw>;
  delegation: CardanoDelegationRaw | undefined;
  utxos: Array<CardanoOutputRaw>;
  protocolParams: ProtocolParamsRaw;
  utxoModelVersion?: number;
};

export type CardanoOperationMode =
  | "send"
  | "delegate"
  | "undelegate"
  | "voteDelegate"
  | "claimReward";

/**
 * Cardano transaction
 */
export type Transaction = TransactionCommon & {
  mode: CardanoOperationMode;
  family: "cardano";
  fees?: BigNumber;
  memo?: string;
  poolId: string | undefined;
  protocolParams?: ProtocolParams;
  /** Target of a `voteDelegate` transaction. */
  voteTarget?: VoteTarget;
};

/**
 * Cardano transaction from a raw JSON
 */
export type TransactionRaw = TransactionCommonRaw & {
  family: "cardano";
  mode: CardanoOperationMode;
  fees?: string;
  memo?: string;
  poolId: string | undefined;
  protocolParams?: ProtocolParams;
  voteTarget?: VoteTarget;
};

export type CardanoLikeNetworkParameters = {
  identifier: string;
  networkId: number;
  chainStartTime: number;
  byronSlotDuration: number;
  byronSlotsPerEpoch: number;
  shelleyStartEpoch: number;
  shelleySlotDuration: number;
  shelleySlotsPerEpoch: number;
  addressPrefix: string;
  poolIdPrefix: string;
  /** Until protocol 10, the network accepted a vote delegation to a DRep that was not registered. */
  protocol10StartTime: number;
};

/**
 * Cardano currency data that will be preloaded.
 */
export type CardanoPreloadData = {
  protocolParams: ProtocolParams;
};

export type CardanoAccount = Account & { cardanoResources: CardanoResources };

export type CardanoAccountRaw = AccountRaw & {
  cardanoResources: CardanoResourcesRaw;
};

/** `deposit` is the stake key deposit the transaction pays, already counted in `totalSpent`. */
export type TransactionStatus = TransactionStatusCommon & {
  deposit?: BigNumber;
};

export type TransactionStatusRaw = TransactionStatusCommonRaw & {
  deposit?: string;
};

export type CardanoOperation = Operation<CardanoOperationExtra>;
export type CardanoOperationRaw = OperationRaw<CardanoOperationExtra>;

export type CardanoOperationExtra = {
  memo?: string;
  deposit?: string;
  refund?: string;
  rewards?: string;
  voteTarget?: VoteTarget;
};
