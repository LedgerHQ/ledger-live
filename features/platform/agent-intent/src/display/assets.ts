const NATIVE_TICKERS: Readonly<Record<string, string>> = {
  ethereum: "ETH",
  solana: "SOL",
  polygon: "POL",
  bsc: "BNB",
  arbitrum: "ETH",
  optimism: "ETH",
  base: "ETH",
};

const TOKEN_TICKERS: Readonly<Record<string, string>> = {
  "ethereum/erc20/usd__coin": "USDC",
  "ethereum/erc20/usd_tether__erc20_": "USDT",
  "ethereum/erc20/dai_stablecoin_v2_0": "DAI",
};

const NATIVE_DECIMALS = { evm: 18, solana: 9 } as const;

function normalizeAssetId(assetId: string): string {
  return assetId.endsWith("/native") ? assetId.slice(0, -"/native".length) : assetId;
}

export function assetTicker(assetId: string): string {
  const id = normalizeAssetId(assetId);
  if (!id.includes("/")) return NATIVE_TICKERS[id] ?? id.toUpperCase();
  return TOKEN_TICKERS[id] ?? (id.split("/").at(-1) ?? id).toUpperCase();
}

export function isSolanaNetwork(network: string): boolean {
  return network.startsWith("solana");
}

export function nativeAsset(network: string): { ticker: string; decimals: number } {
  return isSolanaNetwork(network)
    ? { ticker: "SOL", decimals: NATIVE_DECIMALS.solana }
    : { ticker: assetTicker(network), decimals: NATIVE_DECIMALS.evm };
}
