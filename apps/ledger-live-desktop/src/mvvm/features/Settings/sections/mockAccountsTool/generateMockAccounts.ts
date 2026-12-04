import BigNumber from "bignumber.js";
import { v4 as uuidv4 } from "uuid";
import { type CryptoCurrency, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { MockAccountsRequest } from "@features/flow-settings-debug";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { genAccount } from "@ledgerhq/live-common/mock/account";
import type { Account, AccountUserData } from "@ledgerhq/types-live";
import {
  accountUserDataExportSelector,
  initialState as liveWalletInitialState,
} from "~/renderer/reducers/wallet";

type MockAccount = [Account, AccountUserData];

const STABLECOINS_BY_NETWORK: Record<string, readonly string[]> = {
  ethereum: [
    "ethereum/erc20/usd_tether__erc20_",
    "ethereum/erc20/usd__coin",
    "ethereum/erc20/usds_stablecoin_0xdc035d45d973e3ec169d2276ddab16f1e407384f",
    "ethereum/erc20/usde",
    "ethereum/erc20/dai_stablecoin_v2_0",
  ],
  arbitrum: [
    "arbitrum/erc20/tether_usd",
    "arbitrum/erc20/usd_coin",
    "arbitrum/erc20/usde",
    "arbitrum/erc20/paypal_usd_0x46850ad61c2b7d64d08c9c754f45254596696984",
  ],
  optimism: [
    "optimism/erc20/tether_usd",
    "optimism/erc20/usd_coin",
    "optimism/erc20/usde_0x5d3a1ff2b6bab83b63cd9ad0787074081a52ef34",
  ],
  base: [
    "base/erc20/usd_coin",
    "base/erc20/usds_stablecoin_0x820c137fa70c8691f0e44dc420a5e53c168921dc",
    "base/erc20/usde_0x5d3a1ff2b6bab83b63cd9ad0787074081a52ef34",
  ],
  solana: [
    "solana/spl/es9vmfrzacermjfrf4h2fyd4kconky11mcce8benwnyb",
    "solana/spl/epjfwdd5aufqssqem2qn1xzybapc8g4weggkzwytdt1v",
    "solana/spl/usds_usdswr9apdhk5bvjkmjzff41ffux8bsxdkcr81vtwca",
    "solana/spl/usde_dekqhypn7gmrj5cartqfawefqbzb33hyf6s5icwjeont",
    "solana/spl/paypal_usd_2b1kv6dkpanxd5ixfnxcpjxmkwqjjaymczfhsfu24gxo",
  ],
  tron: [
    "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    "tron/trc20/tekxitehnzsmse2xqrbj4w32run966rdz8",
  ],
  algorand: ["algorand/asa/312769", "algorand/asa/31566704"],
};

export const STABLECOIN_NETWORK_COUNT = Object.keys(STABLECOINS_BY_NETWORK).length;

const withUserData = (account: Account): MockAccount => [
  account,
  accountUserDataExportSelector(liveWalletInitialState, { account }),
];

const accountOf = (currency: CryptoCurrency, tokenIds: readonly string[] = []) =>
  withUserData(
    genAccount(uuidv4(), { currency, tokenIds: tokenIds.length > 0 ? [...tokenIds] : undefined }),
  );

const accountHolding = (currency: CryptoCurrency, tokens: readonly TokenCurrency[]) => {
  const account = genAccount(uuidv4(), { currency });
  account.subAccounts = tokens.map((token, index) => genTokenAccount(index, account, token));
  return withUserData(account);
};

const emptyEthereumAccount = () => {
  const account = genAccount("eth-empty", {
    currency: getCryptoCurrencyById("ethereum"),
    operationsSize: 0,
  });
  account.balance = new BigNumber(0);
  account.spendableBalance = new BigNumber(0);
  return withUserData(account);
};

const randomOf = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

async function stablecoinAccounts(): Promise<MockAccount[]> {
  const store = getCryptoAssetsStore();
  return Promise.all(
    Object.entries(STABLECOINS_BY_NETWORK).map(async ([networkId, tokenIds]) => {
      const tokens = await Promise.all(tokenIds.map(id => store.findTokenById(id)));
      return accountHolding(
        getCryptoCurrencyById(networkId),
        tokens.filter((token): token is TokenCurrency => token !== undefined),
      );
    }),
  );
}

function stockAccounts(stockTokens: readonly TokenCurrency[]): MockAccount[] {
  const tokensByNetwork = new Map<string, TokenCurrency[]>();
  for (const token of stockTokens) {
    tokensByNetwork.set(token.parentCurrencyId, [
      ...(tokensByNetwork.get(token.parentCurrencyId) ?? []),
      token,
    ]);
  }
  return Array.from(tokensByNetwork, ([networkId, tokens]) =>
    accountHolding(getCryptoCurrencyById(networkId), tokens),
  );
}

export async function generateMockAccounts(
  request: MockAccountsRequest,
  currencies: readonly CryptoCurrency[],
  stockTokens: readonly TokenCurrency[],
): Promise<MockAccount[]> {
  switch (request.kind) {
    case "custom":
      return request.currencyIds.map(id => accountOf(getCryptoCurrencyById(id), request.tokenIds));
    case "random":
      return Array.from({ length: request.count }, () => accountOf(randomOf(currencies)));
    case "empty":
      return [emptyEthereumAccount()];
    case "stablecoins":
      return stablecoinAccounts();
    case "stocks":
      return stockAccounts(stockTokens);
  }
}
