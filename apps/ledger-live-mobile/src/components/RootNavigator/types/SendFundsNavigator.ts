import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Operation, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { Account, AccountLike } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import type { GasOptions } from "@ledgerhq/coin-evm/types";
import type { Transaction as EvmTransaction } from "@ledgerhq/live-common/families/evm/types";
import type { TransactionBroadcastError } from "@ledgerhq/live-common/errors/transactionBroadcastErrors";
import type {
  CardanoAccount,
  Transaction as CardanoTransaction,
} from "@ledgerhq/live-common/families/cardano/types";
import type {
  CantonAccount,
  Transaction as CantonTransaction,
} from "@ledgerhq/live-common/families/canton/types";
import type {
  Transaction as BitcoinTransaction,
  TransactionStatus as BitcoinTransactionStatus,
} from "@ledgerhq/live-common/families/bitcoin/types";
import type {
  AlgorandAccount,
  AlgorandTransaction,
  TransactionStatus as AlgorandTransactionStatus,
} from "@ledgerhq/live-common/families/algorand/types";
import {
  CosmosAccount,
  Transaction as CosmosTransaction,
} from "@ledgerhq/live-common/families/cosmos/types";
import type { HederaGenericTransaction } from "@ledgerhq/live-common/families/hedera/types";
import {
  SolanaAccount,
  Transaction as SolanaTransaction,
} from "@ledgerhq/live-common/families/solana/types";
import type { Transaction as RippleTransaction } from "@ledgerhq/live-common/families/xrp/types";
import type { Transaction as ICPTransaction } from "@ledgerhq/live-common/families/internet_computer/types";
import type { Transaction as MinaTransaction } from "@ledgerhq/live-common/families/mina/types";
import type { Transaction as StellarTransaction } from "@ledgerhq/live-common/families/stellar/types";
import type { Transaction as StacksTransaction } from "@ledgerhq/live-common/families/stacks/types";
import type { Transaction as CasperTransaction } from "@ledgerhq/live-common/families/casper/types";
import type { Transaction as TonTransaction } from "@ledgerhq/live-common/families/ton/types";
import type {
  Transaction as KaspaTransaction,
  TransactionStatus as KaspaTransactionStatus,
} from "@ledgerhq/live-common/families/kaspa/types";
import BigNumber from "bignumber.js";
import { Result } from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { ScreenName } from "~/const";

export type SendFundsNavigatorStackParamList = {
  [ScreenName.SendCoin]:
    | {
        currency?: string;
        selectedCurrency?: CryptoCurrency | TokenCurrency;
        /**
         * Ledger currency ids to filter the account list by. Covers every network
         * of a multi-network asset (e.g. all USDT networks), unlike the single
         * `selectedCurrency`. When set, takes precedence over `selectedCurrency`.
         */
        currencyIds?: string[];
        next?: string;
        category?: string;
        notEmptyAccounts?: boolean;
        minBalance?: number;
        extra?: Record<string, unknown>;
      }
    | undefined;
  [ScreenName.SendSelectRecipient]: {
    accountId?: AnyAccountId;
    parentId?: AccountId;
    /**
     * The already-resolved account, forwarded when the send flow is entered from the
     * Modular Asset Drawer. `accountScreenSelector` prefers this over re-resolving from the
     * store by id, so accounts that aren't top-level entries (e.g. token sub-accounts) resolve
     * reliably instead of tripping the "account is missing" invariant.
     */
    account?: AccountLike;
    transaction?: Transaction;
    justScanned?: boolean;
  };
  [ScreenName.SendAmountCoin]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
  };
  [ScreenName.SendSummary]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId?: string;
    transaction: Transaction;
    hideTotal?: boolean;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
    overrideAmountLabel?: string;
    operation?: Operation;
    appName?: string;
  };
  [ScreenName.SendSelectDevice]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
  };
  [ScreenName.SendConnectDevice]: {
    device: Device;
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: Transaction;
    status: TransactionStatus;
    appName?: string;
    selectDeviceLink?: boolean;
    onSuccess?: (payload: unknown) => void;
    onError?: (error: Error) => void;
    analyticsPropertyFlow?: string;
    forceSelectDevice?: boolean;
  };
  [ScreenName.SendValidationSuccess]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    deviceId: string;
    transaction: Transaction;
    result: Operation;
  };
  [ScreenName.SendBroadcastError]:
    | undefined
    | {
        error: TransactionBroadcastError;
        account?: AccountLike;
        accountId?: AnyAccountId;
        parentId?: AccountId;
      };
  [ScreenName.SendValidationError]:
    | undefined
    | {
        error?: Error;
        account?: AccountLike;
        accountId?: AnyAccountId;
        parentId?: AccountId;
      };
  [ScreenName.AlgorandEditMemo]: {
    accountId?: AnyAccountId;
    parentId?: AccountId;
    account: AlgorandAccount;
    transaction: AlgorandTransaction;
    status?: AlgorandTransactionStatus;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.BitcoinEditCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: BitcoinTransaction;
    status?: BitcoinTransactionStatus;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
    satPerByte?: BigNumber | null;
    setSatPerByte?: (_: BigNumber) => void;
  };
  [ScreenName.CardanoEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: CardanoAccount;
    transaction: CardanoTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.CantonEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: CantonAccount;
    transaction: CantonTransaction;
    currentNavigation: ScreenName.SendSummary;
    nextNavigation: ScreenName.SignTransactionSelectDevice | ScreenName.SendSelectDevice;
  };
  [ScreenName.EvmCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: EvmTransaction;
    setTransaction: Result<EvmTransaction>["setTransaction"];
    gasOptions?: GasOptions;
    setCustomStrategyTransactionPatch: React.Dispatch<
      React.SetStateAction<Partial<EvmTransaction> | undefined>
    >;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.EvmEditGasLimit]: {
    accountId: AnyAccountId;
    setGasLimit: (_: BigNumber) => void;
    gasLimit?: BigNumber | null;
    transaction: EvmTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.KaspaEditCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: KaspaTransaction;
    status?: KaspaTransactionStatus;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
    sompiPerByte?: BigNumber | null;
    setSompiPerByte?: (_: BigNumber) => void;
  };
  [ScreenName.StellarEditCustomFees]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: StellarTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.CosmosFamilyEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: CosmosAccount;
    transaction: CosmosTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.HederaEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: HederaGenericTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.XrpEditTag]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    transaction: RippleTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.SolanaEditMemo]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: SolanaAccount;
    transaction: SolanaTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.StellarEditMemoValue]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: StellarTransaction;
    memoType?: string;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
  };
  [ScreenName.StellarEditMemoType]: {
    accountId: AnyAccountId;
    parentId?: AccountId;
    account: Account;
    transaction: StellarTransaction;
    memoType?: string;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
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
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.CasperEditTransferId]: {
    accountId: AnyAccountId;
    account: Account;
    parentId?: AccountId;
    transaction: CasperTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.TonEditComment]: {
    accountId: AnyAccountId;
    account: Account;
    parentId?: AccountId;
    transaction: TonTransaction;
    currentNavigation:
      | ScreenName.SignTransactionSummary
      | ScreenName.SendSummary
      | ScreenName.SwapForm;
    nextNavigation:
      | ScreenName.SignTransactionSelectDevice
      | ScreenName.SendSelectDevice
      | ScreenName.SwapForm;
  };
  [ScreenName.AleoSendBalanceSelection]: {
    account: AccountLike;
    parentAccount?: Account;
    isSelfTransfer: boolean;
    recipient?: string;
    skipRecipientStep?: boolean;
  };
  [ScreenName.AleoMandatoryPrivateSync]: {
    account: AccountLike;
    parentAccount?: Account;
    transaction: Transaction;
  };
};
