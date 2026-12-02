const PROVIDER_ICONS_BASE_URL = "https://cdn.live.ledger.com/icons/providers/boxed";

type SwapProvider = Readonly<{
  displayName: string;
  iconSlug: string;
  aliases?: readonly string[];
}>;

const SWAP_PROVIDERS: Readonly<Record<string, SwapProvider>> = {
  oneinch: { displayName: "One Inch", iconSlug: "oneinch", aliases: ["1inch"] },
  velora: { displayName: "Velora", iconSlug: "velora" },
  okx: { displayName: "OKX", iconSlug: "okx" },
  paraswap: { displayName: "ParaSwap", iconSlug: "velora" },
  uniswap: { displayName: "Uniswap", iconSlug: "uniswap" },
  lifi: { displayName: "LI.FI", iconSlug: "lifi" },
  changelly: { displayName: "Changelly", iconSlug: "changelly" },
  thorswap: { displayName: "THORSwap", iconSlug: "thorswap" },
};

export type SwapProviderDisplay = Readonly<{ label: string; iconUrl?: string }>;

function normalizeProviderName(provider: string): string {
  return provider
    .trim()
    .toLowerCase()
    .replace(/[\s.'"]+/g, "");
}

function findSwapProvider(provider: string): SwapProvider | undefined {
  const key = normalizeProviderName(provider);
  if (Object.hasOwn(SWAP_PROVIDERS, key)) return SWAP_PROVIDERS[key];
  return Object.values(SWAP_PROVIDERS).find(({ aliases }) => aliases?.includes(key));
}

export function swapProviderDisplay(provider: string): SwapProviderDisplay {
  const known = findSwapProvider(provider);
  if (!known) return { label: provider.trim() };
  return {
    label: known.displayName,
    iconUrl: `${PROVIDER_ICONS_BASE_URL}/${known.iconSlug}.svg`,
  };
}
