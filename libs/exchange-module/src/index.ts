import { CustomModule, Transaction, serializeTransaction } from "@ledgerhq/wallet-api-client";
import {
  ExchangeCompleteParams,
  ExchangeCompleteResult,
  ExchangeStartFundParams,
  ExchangeStartResult,
  ExchangeFundResult,
  ExchangeStartSellParams,
  ExchangeStartSwapParams,
  ExchangeSwapParams,
  SwapResult,
  SwapLiveError,
  type CustomSwapParams,
  type CustomSwapResult,
  type GetQuotesResponse,
  type GetQuotesWireArgs,
  type GetTransactionStatusResponse,
  type GetTransactionStatusWireArgs,
  type IsTronifyEnergyDeliveredParams,
  type IsTronifyEnergyDeliveredResult,
  type GetTronifyQuoteParams,
  type GetTronifyQuoteResult,
  type CreateTronifyRentRecordParams,
  type CreateTronifyRentRecordResult,
  type UploadTronifyHashParams,
  type UploadTronifyHashResult,
  TRONIFY_IS_ENERGY_DELIVERED_METHOD,
  TRONIFY_GET_QUOTE_METHOD,
  TRONIFY_CREATE_RENT_RECORD_METHOD,
  TRONIFY_UPLOAD_HASH_METHOD,
} from "./types";

export * from "./types";

// TODO maybe find a better way to type the available custom requests with correct types
export class ExchangeModule extends CustomModule {
  /**
   * Start the exchange process by generating a nonce on Ledger device
   * @param exchangeType - used by the exchange transport to discern between swap/sell/fund
   *
   * @returns - A transaction ID used to complete the exchange process
   */
  async startFund({ provider, fromAccountId }: Omit<ExchangeStartFundParams, "exchangeType">) {
    const result = await this.request<ExchangeStartFundParams, ExchangeFundResult>(
      "custom.exchange.start",
      {
        exchangeType: "FUND",
        provider,
        fromAccountId,
      },
    );

    return result.transactionId;
  }

  /**
   * Start the exchange process by generating a nonce on Ledger device
   * @param provider - provider's id
   *
   * @returns - A transaction ID used to complete the exchange process
   */
  async startSell({ provider, fromAccountId }: Omit<ExchangeStartSellParams, "exchangeType">) {
    const result = await this.request<ExchangeStartSellParams, ExchangeStartResult>(
      "custom.exchange.start",
      {
        exchangeType: "SELL",
        provider,
        fromAccountId,
      },
    );

    return result.transactionId;
  }

  /**
   * Start the swap process by generating a nonce on Ledger device
   * @param exchangeType - used by the exchange transport to discern between swap/sell/fund
   *
   * @returns - A transaction ID used to complete the exchange process
   */
  async startSwap({
    exchangeType,
    provider,
    fromAccountId,
    toAccountId,
    tokenCurrency,
    isEmbedded,
    swapEntryPoint,
  }: ExchangeStartSwapParams) {
    const result = await this.request<ExchangeStartSwapParams, ExchangeStartResult>(
      "custom.exchange.start",
      {
        exchangeType,
        provider,
        fromAccountId,
        toAccountId,
        tokenCurrency,
        isEmbedded,
        swapEntryPoint,
      },
    );

    return {
      transactionId: result.transactionId,
      device: result.device,
    };
  }

  /**
   * Complete an exchange swap process by passing by the exchange content and its signature.
   * User will be prompted on its device to approve the swap exchange operation.
   * If the exchange is validated, the transaction is then signed and broadcasted to the network.
   * @param provider - Used to verify the signature
   * @param fromAccountId - Identifier of the account used as a source for the tx or parent account (for "new token")
   * @param toAccountId - Identifier of the account or parent account (for "new token") used as a destination
   * @param swapId - Identifier of the swap used by backend
   * @param tokenCurrency - "new token" used in the transaction, not listed yet in wallet-api list
   * @param transaction - Transaction containing the recipient and amount
   * @param binaryPayload - Blueprint of the data that we'll allow signing
   * @param signature - Ensures the source of the payload
   * @param feesStrategy - Slow / Medium / Fast
   *
   * @returns - The broadcasted transaction hash.
   */
  async completeSwap({
    provider,
    fromAccountId,
    toAccountId,
    swapId,
    transaction,
    binaryPayload,
    signature,
    feeStrategy,
    tokenCurrency,
    isEmbedded,
    swapEntryPoint,
  }: {
    provider: string;
    fromAccountId: string;
    toAccountId: string;
    swapId: string;
    transaction: Transaction;
    binaryPayload: string;
    signature: string;
    feeStrategy: ExchangeCompleteParams["feeStrategy"];
    tokenCurrency?: string;
    isEmbedded?: boolean;
    swapEntryPoint?: string;
  }) {
    const result = await this.request<ExchangeCompleteParams, ExchangeCompleteResult>(
      "custom.exchange.complete",
      {
        exchangeType: "SWAP",
        provider,
        fromAccountId,
        toAccountId,
        swapId,
        rawTransaction: serializeTransaction(transaction),
        hexBinaryPayload: binaryPayload,
        hexSignature: signature,
        feeStrategy,
        tokenCurrency,
        isEmbedded,
        swapEntryPoint,
      },
    );

    return result.transactionHash;
  }

  async swap({
    provider,
    fromAccountId,
    toAccountId,
    tokenCurrency,
    fromAmount,
    fromAmountAtomic,
    quoteId,
    toNewTokenId,
    feeStrategy,
    swapAppVersion,
    sponsored,
    isEmbedded,
    swapEntryPoint,
    correlationId,
    sourceCurrencyCategory,
    targetCurrencyCategory,
  }: ExchangeSwapParams) {
    const { operationHash, swapId } = await this.request<ExchangeSwapParams, SwapResult>(
      "custom.exchange.swap",
      {
        exchangeType: "SWAP",
        provider,
        fromAccountId,
        toAccountId,
        tokenCurrency,
        fromAmount,
        fromAmountAtomic,
        quoteId,
        toNewTokenId,
        feeStrategy,
        swapAppVersion,
        sponsored,
        isEmbedded,
        swapEntryPoint,
        correlationId,
        sourceCurrencyCategory,
        targetCurrencyCategory,
      },
    );

    return { operationHash, swapId };
  }

  /**
   * Fetch swap quotes from the Ledger swap backend (via Wallet API host).
   */
  async getQuotes(params: GetQuotesWireArgs): Promise<GetQuotesResponse> {
    return await this.request<GetQuotesWireArgs, GetQuotesResponse>(
      "custom.exchange.getQuotes",
      params,
    );
  }

  /**
   * Run the device-intent-based swap flow on the wallet host.
   *
   * Result fields are additive; see {@link CustomSwapResult}.
   */
  async customSwap(params: CustomSwapParams): Promise<CustomSwapResult> {
    return await this.request<CustomSwapParams, CustomSwapResult>("custom.swap", params);
  }

  /**
   * Fetch swap transaction status from the Wallet API host.
   */
  async getTransactionStatus(
    params: GetTransactionStatusWireArgs,
  ): Promise<GetTransactionStatusResponse> {
    return await this.request<GetTransactionStatusWireArgs, GetTransactionStatusResponse>(
      "custom.exchange.getTransactionStatus",
      params,
    );
  }

  /** Tronify rent for a TRC-20 transfer, next to the TRX burn it replaces. */
  async getTronifyQuote(params: GetTronifyQuoteParams): Promise<GetTronifyQuoteResult> {
    return await this.request<GetTronifyQuoteParams, GetTronifyQuoteResult>(
      TRONIFY_GET_QUOTE_METHOD,
      params,
    );
  }

  /**
   * Create the Tronify order and get its unsigned rent payment. Sign `rawTransaction` with
   * `transaction.signRaw` and `broadcast: false`, then pass the result to `uploadTronifyHash`.
   */
  async createTronifyRentRecord(
    params: CreateTronifyRentRecordParams,
  ): Promise<CreateTronifyRentRecordResult> {
    return await this.request<CreateTronifyRentRecordParams, CreateTronifyRentRecordResult>(
      TRONIFY_CREATE_RENT_RECORD_METHOD,
      params,
    );
  }

  /** Send the signed rent payment to Tronify, which broadcasts it and delegates the energy. */
  async uploadTronifyHash(params: UploadTronifyHashParams): Promise<UploadTronifyHashResult> {
    return await this.request<UploadTronifyHashParams, UploadTronifyHashResult>(
      TRONIFY_UPLOAD_HASH_METHOD,
      params,
    );
  }

  /**
   * Whether the energy rented from Tronify has reached the TRON account. Poll it after
   * `uploadHash` and before `completeSwap`. See {@link IsTronifyEnergyDeliveredResult} for what
   * `delivered` does and does not guarantee.
   */
  async isTronifyEnergyDelivered(
    params: IsTronifyEnergyDeliveredParams,
  ): Promise<IsTronifyEnergyDeliveredResult> {
    return await this.request<IsTronifyEnergyDeliveredParams, IsTronifyEnergyDeliveredResult>(
      TRONIFY_IS_ENERGY_DELIVERED_METHOD,
      params,
    );
  }

  /**
   * Complete an exchange sell process by passing by the exchange content and its signature.
   * User will be prompted on its device to approve the sell exchange operation.
   * If the exchange is validated, the transaction is then signed and broadcasted to the network.
   * @param provider - Used to verify the signature
   * @param fromAccountId - Identifier of the account used as a source for the tx
   * @param transaction - Transaction containing the recipient and amount
   * @param binaryPayload - Blueprint of the data that we'll allow signing
   * @param signature - Ensures the source of the payload
   * @param feesStrategy - Slow / Medium / Fast
   *
   * @returns - The broadcasted transaction hash.
   */
  async completeSell({
    provider,
    fromAccountId,
    transaction,
    binaryPayload,
    signature,
    feeStrategy,
  }: {
    provider: string;
    fromAccountId: string;
    transaction: Transaction;
    binaryPayload: string | Buffer; // Support Coinify Buffer legacy
    signature: string | Buffer; // Support Coinify Buffer legacy
    feeStrategy: ExchangeCompleteParams["feeStrategy"];
  }): Promise<string> {
    const result = await this.request<ExchangeCompleteParams, ExchangeCompleteResult>(
      "custom.exchange.complete",
      {
        exchangeType: "SELL",
        provider,
        fromAccountId,
        rawTransaction: serializeTransaction(transaction),
        hexBinaryPayload:
          typeof binaryPayload === "string" ? binaryPayload : binaryPayload.toString("hex"),
        hexSignature: typeof signature === "string" ? signature : signature.toString("hex"),
        feeStrategy,
      },
    );

    return result.transactionHash;
  }

  /**
   * open a drawer to display errors that Ledger live can't display itself
   * @param error, the error to display
   * @returns nothing
   */
  async throwExchangeErrorToLedgerLive({
    error,
  }: {
    error: SwapLiveError | undefined;
  }): Promise<void> {
    await this.request<SwapLiveError | undefined, void>("custom.exchange.error", error);
    return;
  }

  /**
   * Complete an exchange fund process by passing by the exchange content and its signature.
   * User will be prompted on its device to approve the fund exchange operation.
   * If the exchange is validated, the transaction is then signed and broadcasted to the network.
   * @param provider - Used to verify the signature
   * @param fromAccountId - Identifier of the account used as a source for the tx
   * @param transaction - Transaction containing the recipient and amount
   * @param binaryPayload - Blueprint of the data that we'll allow signing
   * @param signature - Ensures the source of the payload
   * @param feesStrategy - Slow / Medium / Fast
   *
   * @returns - The broadcasted transaction hash.
   */
  async completeFund({
    provider,
    fromAccountId,
    transaction,
    binaryPayload,
    signature,
    feeStrategy,
  }: {
    provider: string;
    fromAccountId: string;
    transaction: Transaction;
    binaryPayload: Buffer | string;
    signature: Buffer | string;
    feeStrategy: ExchangeCompleteParams["feeStrategy"];
  }): Promise<string> {
    const result = await this.request<ExchangeCompleteParams, ExchangeCompleteResult>(
      "custom.exchange.complete",
      {
        exchangeType: "FUND",
        provider,
        fromAccountId,
        rawTransaction: serializeTransaction(transaction),
        hexBinaryPayload:
          typeof binaryPayload === "string" ? binaryPayload : binaryPayload.toString("hex"),
        hexSignature: typeof signature === "string" ? signature : signature.toString("hex"),
        feeStrategy,
      },
    );

    return result.transactionHash;
  }
}
