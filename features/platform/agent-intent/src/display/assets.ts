const NATIVE_TICKERS: Readonly<Record<string, string>> = {
  ethereum: "ETH",
  ethereum_sepolia: "ETH",
  arc_testnet: "USDC",
  solana: "SOL",
};

const TOKEN_TICKERS: Readonly<Record<string, string>> = {
  "ethereum/erc20/usd__coin": "USDC",
  "ethereum/erc20/usd_tether__erc20_": "USDT",
  "ethereum/erc20/dai_stablecoin_v2_0": "DAI",
};

const NATIVE_DECIMALS = { evm: 18, solana: 9 } as const;

export const EVM_NATIVE_DECIMALS = NATIVE_DECIMALS.evm;

function ownValue(map: Readonly<Record<string, string>>, key: string): string | undefined {
  return Object.hasOwn(map, key) ? map[key] : undefined;
}

export function normalizeAssetId(assetId: string): string {
  return assetId.endsWith("/native") ? assetId.slice(0, -"/native".length) : assetId;
}

export function isNativeAssetId(assetId: string): boolean {
  return !normalizeAssetId(assetId).includes("/");
}

export function assetTicker(assetId: string): string {
  const id = normalizeAssetId(assetId);
  if (isNativeAssetId(id)) return ownValue(NATIVE_TICKERS, id) ?? id.toUpperCase();
  return ownValue(TOKEN_TICKERS, id) ?? (id.split("/").at(-1) ?? id).toUpperCase();
}

export function isSolanaNetwork(network: string): boolean {
  return network.startsWith("solana");
}

export function nativeAsset(network: string): { ticker: string; decimals: number } {
  return isSolanaNetwork(network)
    ? { ticker: "SOL", decimals: NATIVE_DECIMALS.solana }
    : { ticker: assetTicker(network), decimals: NATIVE_DECIMALS.evm };
}
