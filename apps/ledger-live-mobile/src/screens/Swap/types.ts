import type { ExchangeRate, MappedSwapOperation } from "@ledgerhq/live-common/exchange/swap/types";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { Currency } from "@domain/entity-currency";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type {
  Account,
  AccountLike,
  Operation,
  SwapOperation,
  AnyAccountId,
  WalletApiAccountId,
  TokenCurrencyId,
} from "@ledgerhq/types-live";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { SwapNavigatorParamList } from "~/components/RootNavigator/types/SwapNavigator";
import type { ScreenName } from "~/const";

export type PendingOperationParamList = NativeStackScreenProps<
  SwapNavigatorParamList,
  ScreenName.SwapPendingOperation
>;

export type OperationDetailsParamList = NativeStackScreenProps<
  SwapNavigatorParamList,
  ScreenName.SwapOperationDetails
>;
export type SwapCustomErrorProps = NativeStackScreenProps<
  SwapNavigatorParamList,
  ScreenName.SwapCustomError
>;

export type Target = "from" | "to";

export interface DetailsSwapParamList {
  accountId?: AnyAccountId;
  currency?: CryptoCurrency | TokenCurrency;
  rate?: ExchangeRate;
  transaction?: Transaction;
  target?: Target;
}

export type SwapSelectCurrency = {
  currencies: Currency[];
  provider?: string;
};

export type SwapOperationDetails = Omit<
  MappedSwapOperation,
  "fromAccount" | "toAccount" | "operation" | "date"
> & {
  operation: Operation;
  fromAccountId: AnyAccountId;
  toAccountId: AnyAccountId;
};

export type SwapPendingOperation = {
  swapOperation: SwapOperation;
  isEmbeddedSwap?: boolean;
  sponsored?: boolean;
  sourceCurrencyCategory?: string[];
  targetCurrencyCategory?: string[];
};

export type SwapHistoryParams = {
  swapId?: string;
};

export interface DefaultAccountSwapParamList {
  defaultAccount?: AccountLike;
  defaultParentAccount?: Account;
  defaultCurrency?: CryptoCurrency | TokenCurrency;
  affiliate?: string;
  fromPath?: string;
  toTokenId?: TokenCurrencyId;
  fromTokenId?: string;
  amountFrom?: string;
  toCurrencyId?: string;
  fromCurrencyId?: string;
  toAccountId?: AnyAccountId | WalletApiAccountId;
  fromAccountId?: AnyAccountId | WalletApiAccountId;
}
