export type SwapQuote = Readonly<{
  provider: string;
  providerType: string;
  type: string;
  fromAmount: string;
  toAmount: string;
  exchangeRate?: string;
  slippage?: number;
  gasLimit?: string;
  approvalRequired: boolean;
  permitRequired?: boolean;
  customFields?: Readonly<Record<string, unknown>>;
  allowanceSpender?: string;
  allowanceToken?: string;
  allowanceAmount?: bigint;
  approvalAmount?: bigint;
  approvalCalldata?: string;
  pullsThroughAllowance?: boolean;
}>;

export type SwapQuoteRequest = Readonly<{
  from: string;
  to: string;
  amountFrom: string;
  sender: string;
  provider: string;
}>;

export type DexTransactionRequest = SwapQuoteRequest & Readonly<{ quote: SwapQuote }>;
