import type {
  Operation,
  StakingAccount,
  StakingAccountRaw,
  StakingDelegation,
  StakingUnbonding,
  TokenAccount,
  TokenAccountRaw,
  TransactionCommon,
  TransactionCommonRaw,
  TransactionStatusCommon,
  TransactionStatusCommonRaw,
} from "@ledgerhq/types-live";
import type BigNumber from "bignumber.js";
import type { TokenAccountState } from "@ledgerhq/coin-solana/network/chain/account/token";
import type {
  SolanaOperationExtra,
  SolanaOperationExtraRaw,
  SolanaTokenAccountExtensions,
} from "@ledgerhq/coin-solana/types";
import type { TransferFee } from "../../bridge/generic-coin-framework/types";

// Encapsulate for LLD et LLM
export * from "@ledgerhq/coin-solana/types";

export type SolanaStakingPosition = StakingDelegation | StakingUnbonding;

export type SolanaStakeWithMeta = {
  stake: SolanaStakingPosition;
  meta: {
    validator?: {
      name?: string;
      img?: string;
      url?: string;
    };
  };
};

export type SolanaAccount = StakingAccount;

export type SolanaAccountRaw = StakingAccountRaw;

export type SolanaTokenAccount = TokenAccount & {
  state?: TokenAccountState;
  extensions?: SolanaTokenAccountExtensions | undefined;
};

export type SolanaTokenAccountRaw = TokenAccountRaw & {
  state?: TokenAccountState;
  extensions?: string;
};

export type SolanaOperation = Operation<SolanaOperationExtra>;

export type SolanaOperationRaw = Operation<SolanaOperationExtraRaw>;

export type SolanaTransactionMode =
  | "send"
  | "stake"
  | "delegate"
  | "undelegate"
  | "unstake"
  | "opt-in"
  | "approve"
  | "revoke"
  | "split";

export type Transaction = TransactionCommon & {
  family: "solana";
  mode?: SolanaTransactionMode;
  memoType?: string | null;
  memoValue?: string | null;
  assetReference?: string;
  assetOwner?: string;
  familySpecificData?: { stakeAccountSeed?: string };
  feeParameters?: { stakeAccountAddress?: string };
  transferFee?: TransferFee;
  stakeAccountRent?: BigNumber;
  ownerTokenAccount?: string;
  recipientTokenAccount?: string;
  recipientWalletAddress?: string;
  userInputType?: string;
  raw?: string;
  templateId?: string;
};

export type TransactionRaw = TransactionCommonRaw & {
  family: "solana";
  mode?: SolanaTransactionMode;
  assetReference?: string;
  assetOwner?: string;
  memoType?: string | null;
  memoValue?: string | null;
  familySpecificData?: { stakeAccountSeed?: string };
  raw?: string;
  templateId?: string;
};

export type TransactionStatus = TransactionStatusCommon;
export type TransactionStatusRaw = TransactionStatusCommonRaw;
