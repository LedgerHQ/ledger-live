import type { GasOptions } from "@ledgerhq/coin-evm/types";
import type { Transaction as EvmTransaction } from "@ledgerhq/live-common/families/evm/types";
import { SwapLiveError } from "@ledgerhq/live-common/exchange/swap/types";

import type {
  AlgorandAccount,
  AlgorandTransaction,
  TransactionStatus as AlgorandTransactionStatus,
} from "@ledgerhq/live-common/families/algorand/types";
import type {
  Transaction as BitcoinTransaction,
  TransactionStatus as BitcoinTransactionStatus,
} from "@ledgerhq/live-common/families/bitcoin/types";
import type {
  CardanoAccount,
  Transaction as CardanoTransaction,
} from "@ledgerhq/live-common/families/cardano/types";
import type { Transaction as CasperTransaction } from "@ledgerhq/live-common/families/casper/types";
import {
  CosmosAccount,
  Transaction as CosmosTransaction,
} from "@ledgerhq/live-common/families/cosmos/types";
import type { HederaGenericTransaction } from "@ledgerhq/live-common/families/hedera/types";
import type { Transaction as ICPTransaction } from "@ledgerhq/live-common/families/internet_computer/types";
import {
  SolanaAccount,
  Transaction as SolanaTransaction,
} from "@ledgerhq/live-common/families/solana/types";
import type { Transaction as MinaTransaction } from "@ledgerhq/live-common/families/mina/types";
import type { Transaction as StacksTransaction } from "@ledgerhq/live-common/families/stacks/types";
import type { Transaction as StellarTransaction } from "@ledgerhq/live-common/families/stellar/types";
import type { Transaction as TonTransaction } from "@ledgerhq/live-common/families/ton/types";
import type { Transaction as RippleTransaction } from "@ledgerhq/live-common/families/xrp/types";
import type {
  Transaction as KaspaTransaction,
  TransactionStatus as KaspaTransactionStatus,
} from "@ledgerhq/live-common/families/kaspa/types";
import { Account, AnyAccountId, AccountId } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { ScreenName } from "~/const";
import type {
  DefaultAccountSwapParamList,
  DetailsSwapParamList,
  SwapHistoryParams,
  SwapOperationDetails,
  SwapPendingOperation,
  SwapSelectCurrency,
} from "~/screens/Swap/types";

export type SwapNavigatorParamList = {
  [ScreenName.SwapTab]:
    | DetailsSwapParamList
    | DefaultAccountSwapParamList
    | SwapSelectCurrency
    | SwapPendingOperation;
  [ScreenName.SwapHistory]: SwapHistoryParams | undefined;
  [ScreenName.SwapPendingOperation]: SwapPendingOperation;
  [ScreenName.SwapOperationDetails]: {
    swapOperation: SwapOperationDetails;
    fromPendingOperation?: true;
  };
  [ScreenName.AlgorandEditMemo]: {
    accountId?: AnyAccountId;
    parentId?: AccountId;
    account: AlgorandAccount;
    transaction: AlgorandTransaction;
    status?: AlgorandTransactionStatus;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.BitcoinEditCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: BitcoinTransaction;
    status?: BitcoinTransactionStatus;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
    satPerByte?: BigNumber | null;
    setSatPerByte?: (_: BigNumber) => void;
  };
  [ScreenName.CardanoEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: CardanoAccount;
    transaction: CardanoTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.EvmCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: EvmTransaction;
    gasOptions?: GasOptions;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.EvmEditGasLimit]: {
    accountId: AnyAccountId;
    setGasLimit: (_: BigNumber) => void;
    gasLimit?: BigNumber | null;
    transaction: EvmTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.KaspaEditCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: KaspaTransaction;
    status?: KaspaTransactionStatus;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
    sompiPerByte?: BigNumber | null;
    setSompiPerByte?: (_: BigNumber) => void;
  };
  [ScreenName.StellarEditMemoValue]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: StellarTransaction;
    memoType?: string;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
  };
  [ScreenName.StellarEditCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: StellarTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.CosmosFamilyEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: CosmosAccount;
    transaction: CosmosTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.HederaEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: HederaGenericTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.XrpEditTag]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: RippleTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.SolanaEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: SolanaAccount;
    transaction: SolanaTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.StellarEditMemoType]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: StellarTransaction;
    memoType?: string;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.InternetComputerEditMemo]: {
    accountId: AnyAccountId;
    account: Account;
    parentId?: AccountId;
    transaction: ICPTransaction;
    currentNavigation: ScreenName.SignTransactionSummary;
  };
  [ScreenName.MinaEditMemo]: {
    accountId: AnyAccountId;
    account: Account;
    parentId?: AccountId;
    transaction: MinaTransaction;
    currentNavigation: ScreenName.SignTransactionSummary;
  };

  [ScreenName.StacksEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: StacksTransaction;
    memoType?: string;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.CasperEditTransferId]: {
    accountId: AnyAccountId;
    account: Account;
    parentId?: AccountId;
    transaction: CasperTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.TonEditComment]: {
    accountId: AnyAccountId;
    account: Account;
    parentId?: AccountId;
    transaction: TonTransaction;
    currentNavigation: ScreenName.SignTransactionSummary | ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.SwapCustomError]: {
    error?: SwapLiveError | Error;
  };
  [ScreenName.SwapLoading]: undefined;
};
