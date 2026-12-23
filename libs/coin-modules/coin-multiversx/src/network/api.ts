import network from "@ledgerhq/live-network";
import { METACHAIN_SHARD, MAX_PAGINATION_SIZE, MAX_PAGINATION_RESULT_WINDOW } from "../constants";
import type {
  ESDTToken,
  MultiversXApiTransaction,
  MultiversXDelegation,
  MultiversXProvider,
  MultiversXRound,
  MultiversXTransactionAction,
  MultiversXTransactionMode,
  MultiversXTransferOptions,
  NetworkInfo,
} from "../types";
import { MultiversXAccount } from "./dtos/multiversx-account";

interface NetworkInfoResponse {
  data: {
    config: {
      erd_chain_id: string;
      erd_denomination: number;
      erd_min_gas_limit: number;
      erd_min_gas_price: number;
      erd_gas_per_data_byte: number;
      erd_gas_price_modifier: string;
    };
  };
}

interface SubmitTransactionResponse {
  data: {
    txHash: string;
  };
}

interface BlockRoundResponse {
  round: number;
}

const decodeTransactionMode = (action?: MultiversXTransactionAction): string => {
  if (!action) return "send";
  if (!action.category) return "send";
  if (action.category !== "stake") return "send";
  return action.name;
};

async function fetchAllTransactions(
  url: string,
  totalCount: number,
): Promise<MultiversXApiTransaction[]> {
  const allTransactions: MultiversXApiTransaction[] = [];
  const seenHashes = new Set<string>();
  let from = 0;
  let before: number | undefined;

  while (allTransactions.length < totalCount) {
    const beforeParam = before ? `&before=${before}` : "";
    const { data } = await network<MultiversXApiTransaction[]>({
      method: "GET",
      url: `${url}&from=${from}&size=${MAX_PAGINATION_SIZE}${beforeParam}`,
    });
    const transactions = data ?? [];

    for (const transaction of transactions) {
      if (transaction.txHash && seenHashes.has(transaction.txHash)) continue;
      if (transaction.txHash) seenHashes.add(transaction.txHash);
      allTransactions.push(transaction);
    }

    if (transactions.length < MAX_PAGINATION_SIZE) break;

    from += MAX_PAGINATION_SIZE;
    if (from + MAX_PAGINATION_SIZE <= MAX_PAGINATION_RESULT_WINDOW) continue;

    const oldest = transactions[transactions.length - 1].timestamp;
    if (oldest === undefined || oldest + 1 === before) {
      throw new Error("MultiversX pagination cannot move past the API result window");
    }

    // `before` is exclusive: re-read the oldest second so same-timestamp transactions are kept
    before = oldest + 1;
    from = 0;
  }

  return allTransactions;
}

export class MultiversXNetworkApi {
  private readonly API_URL: string;
  private readonly DELEGATION_API_URL: string;

  constructor(API_URL: string, DELEGATION_API_URL: string) {
    this.API_URL = API_URL;
    this.DELEGATION_API_URL = DELEGATION_API_URL;
  }

  async getAccountDetails(
    addr: string,
  ): Promise<{ balance: string; nonce: number; isGuarded: boolean }> {
    const {
      data: { balance, nonce, isGuarded },
    } = await network<MultiversXAccount>({
      method: "GET",
      url: `${this.API_URL}/accounts/${addr}?withGuardianInfo=true`,
    });
    return { balance: balance.toString(), nonce, isGuarded };
  }

  async getProviders(): Promise<MultiversXProvider[]> {
    const { data: providers } = await network<MultiversXProvider[]>({
      method: "GET",
      url: `${this.DELEGATION_API_URL}/providers`,
    });
    return providers;
  }

  async getNetworkConfig(): Promise<NetworkInfo> {
    const {
      data: {
        data: {
          config: {
            erd_chain_id: chainId,
            erd_denomination: denomination,
            erd_min_gas_limit: gasLimit,
            erd_min_gas_price: gasPrice,
            erd_gas_per_data_byte: gasPerByte,
            erd_gas_price_modifier: gasPriceModifier,
          },
        },
      },
    } = await network<NetworkInfoResponse>({
      method: "GET",
      url: `${this.API_URL}/network/config`,
    });
    return { chainID: chainId, denomination, gasLimit, gasPrice, gasPerByte, gasPriceModifier };
  }

  async submit(signedTxJson: string): Promise<string> {
    const transaction = JSON.parse(signedTxJson);
    const {
      data: {
        data: { txHash: hash },
      },
    } = await network<SubmitTransactionResponse>({
      method: "POST",
      url: `${this.API_URL}/transaction/send`,
      data: transaction,
    });
    if (!hash) {
      throw new Error("broadcast failed: txHash missing in response");
    }
    return hash;
  }

  async getHistory(addr: string, startAt: number): Promise<MultiversXApiTransaction[]> {
    const after = Math.max(1, startAt);
    const { data: transactionsCount } = await network<number>({
      method: "GET",
      url: `${this.API_URL}/accounts/${addr}/transactions/count?after=${after}`,
    });

    const allTransactions = await fetchAllTransactions(
      `${this.API_URL}/accounts/${addr}/transactions?after=${after}&withOperations=true&withScResults=true`,
      transactionsCount,
    );
    for (const transaction of allTransactions) {
      transaction.mode = decodeTransactionMode(transaction.action) as MultiversXTransactionMode;
    }
    return allTransactions;
  }

  async getAccountDelegations(addr: string): Promise<MultiversXDelegation[]> {
    const { data: delegations } = await network<MultiversXDelegation[]>({
      method: "GET",
      url: `${this.DELEGATION_API_URL}/accounts/${addr}/delegations`,
    });
    return delegations ?? [];
  }

  async getESDTTransactionsForAddress(
    addr: string,
    token: string,
    startAt: number,
  ): Promise<MultiversXApiTransaction[]> {
    const after = Math.max(1, startAt);
    const { data: tokenTransactionsCount } = await network<number>({
      method: "GET",
      url: `${this.API_URL}/accounts/${addr}/transactions/count?token=${token}&after=${after}`,
    });

    const allTokenTransactions = await fetchAllTransactions(
      `${this.API_URL}/accounts/${addr}/transactions?token=${token}&after=${after}`,
      tokenTransactionsCount,
    );

    for (const esdtTransaction of allTokenTransactions) {
      (esdtTransaction as { transfer?: string }).transfer =
        "esdt" as unknown as MultiversXTransferOptions;
    }

    return allTokenTransactions;
  }

  async getESDTTokensForAddress(addr: string): Promise<ESDTToken[]> {
    const { data: tokensCount } = await network<number>({
      method: "GET",
      url: `${this.API_URL}/accounts/${addr}/tokens/count`,
    });

    const allTokens: ESDTToken[] = [];
    let from = 0;
    while (from < tokensCount) {
      const { data: tokens } = await network<ESDTToken[]>({
        method: "GET",
        url: `${this.API_URL}/accounts/${addr}/tokens?from=${from}&size=${MAX_PAGINATION_SIZE}`,
      });
      allTokens.push(...(tokens ?? []));
      from = from + MAX_PAGINATION_SIZE;
    }
    return allTokens;
  }

  async getESDTTokensCountForAddress(addr: string): Promise<number> {
    const { data: tokensCount } = await network<number>({
      method: "GET",
      url: `${this.API_URL}/accounts/${addr}/tokens/count`,
    });
    return tokensCount;
  }

  async getBlockchainBlockHeight(): Promise<number> {
    const {
      data: [{ round: blockHeight }],
    } = await network<BlockRoundResponse[]>({
      method: "GET",
      url: `${this.API_URL}/blocks?shard=${METACHAIN_SHARD}&fields=round`,
    });
    return blockHeight;
  }

  async getLatestRound(): Promise<MultiversXRound> {
    const {
      data: [latestRound],
    } = await network<MultiversXRound[]>({
      method: "GET",
      url: `${this.API_URL}/blocks?shard=${METACHAIN_SHARD}&size=1&fields=round,timestamp,timestampMs`,
    });
    if (!latestRound) {
      throw new Error("MultiversX API returned no metachain block");
    }
    return latestRound;
  }

  async getRound(round: number): Promise<MultiversXRound> {
    const { data } = await network<MultiversXRound>({
      method: "GET",
      url: `${this.API_URL}/rounds/${METACHAIN_SHARD}/${round}?fields=round,timestamp,timestampMs`,
    });
    return data;
  }

  async getRoundTransactions(round: number): Promise<MultiversXApiTransaction[]> {
    const transactions: MultiversXApiTransaction[] = [];
    let searchAfter: string | undefined;

    do {
      const cursor = searchAfter ? `&searchAfter=${encodeURIComponent(searchAfter)}` : "";
      const { data } = await network<MultiversXApiTransaction[]>({
        method: "GET",
        url: `${this.API_URL}/transactions?round=${round}&withOperations=true&size=${MAX_PAGINATION_SIZE}${cursor}`,
      });
      const page = data ?? [];
      transactions.push(...page);
      searchAfter =
        page.length < MAX_PAGINATION_SIZE ? undefined : page[page.length - 1].searchAfter;
    } while (searchAfter);

    return transactions;
  }

  async getAccountNonce(addr: string): Promise<number> {
    const { nonce } = await this.getAccountDetails(addr);
    return nonce;
  }
}

export function createNetworkApi(
  apiEndpoint: string,
  delegationApiEndpoint: string,
): MultiversXNetworkApi {
  return new MultiversXNetworkApi(apiEndpoint, delegationApiEndpoint);
}
