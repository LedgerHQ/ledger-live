import { SwapBlockedError } from "./errors";
import type { SwapQuote } from "./swapQuote";

export type DexQuoteCheck = (quote: SwapQuote, sender: string) => void;

export type SwapProvider = Readonly<{
  displayName: string;
  iconSlug?: string;
  aliases?: readonly string[];
  dex?: Readonly<{ checkQuote: DexQuoteCheck }>;
  pluginAppName?: string;
  approvesProxy?: boolean;
  answersWithCalldata?: boolean;
}>;

export type SwapProviderRegistry = Readonly<Record<string, SwapProvider>>;

export type KnownSwapProvider = Readonly<{ key: string; provider: SwapProvider }>;

const PROVIDER_ICONS_BASE_URL = "https://cdn.live.ledger.com/icons/providers/boxed";

const requireSlippage: DexQuoteCheck = quote => {
  if (typeof quote.slippage !== "number" || !Number.isFinite(quote.slippage)) {
    throw new SwapBlockedError("quote_unavailable", `${quote.provider} quoted no slippage.`);
  }
};

const requireVeloraRoute: DexQuoteCheck = (quote, sender) => {
  requireSlippage(quote, sender);
  const raw = quote.customFields?.priceRoute;
  let route: unknown = raw;
  if (typeof raw === "string") {
    try {
      route = JSON.parse(raw);
    } catch (cause) {
      throw new SwapBlockedError("quote_unavailable", "The Velora route is malformed.", { cause });
    }
  }
  if (
    !isRecord(route) ||
    typeof route.srcToken !== "string" ||
    typeof route.destToken !== "string"
  ) {
    throw new SwapBlockedError("quote_unavailable", "The Velora quote carries no usable route.");
  }
};

const requireOkxRouteForSender: DexQuoteCheck = (quote, sender) => {
  const fields = quote.customFields;
  if (!isRecord(fields) || !isRecord(fields.quoteData)) {
    throw new SwapBlockedError("quote_unavailable", "The OKX quote carries no usable route.");
  }
  const outputGoesToThisWallet =
    typeof fields.userWalletAddress === "string" &&
    fields.userWalletAddress.toLowerCase() === sender.toLowerCase();
  if (!outputGoesToThisWallet) {
    throw new SwapBlockedError("quote_unavailable", "The OKX quote was not built for this wallet.");
  }
};

export const SWAP_PROVIDERS: SwapProviderRegistry = {
  oneinch: {
    displayName: "1inch",
    iconSlug: "oneinch",
    aliases: ["1inch"],
    dex: { checkQuote: requireSlippage },
    pluginAppName: "1inch",
  },
  velora: {
    displayName: "Velora",
    iconSlug: "velora",
    dex: { checkQuote: requireVeloraRoute },
    pluginAppName: "Velora",
  },
  okx: {
    displayName: "OKX",
    iconSlug: "okx",
    dex: { checkQuote: requireOkxRouteForSender },
    approvesProxy: true,
  },
  paraswap: { displayName: "ParaSwap", iconSlug: "velora" },
  uniswap: { displayName: "Uniswap", iconSlug: "uniswap" },
  lifi: { displayName: "LI.FI", iconSlug: "lifi", answersWithCalldata: true },
  changelly: { displayName: "Changelly", iconSlug: "changelly" },
  thorswap: { displayName: "THORSwap", iconSlug: "thorswap" },
};

export function findSwapProvider(
  name: string,
  registry: SwapProviderRegistry = SWAP_PROVIDERS,
): KnownSwapProvider | undefined {
  const key = normalizeProviderName(name);
  if (Object.hasOwn(registry, key)) return { key, provider: registry[key] };
  const aliased = Object.entries(registry).find(([, provider]) => provider.aliases?.includes(key));
  return aliased && { key: aliased[0], provider: aliased[1] };
}

function isDexQuote(quote: Pick<SwapQuote, "providerType">): boolean {
  return quote.providerType.toUpperCase() === "DEX";
}

export function quoteDexProvider(
  quote: Pick<SwapQuote, "provider" | "providerType">,
  registry: SwapProviderRegistry = SWAP_PROVIDERS,
): KnownSwapProvider | undefined {
  if (!isDexQuote(quote)) return undefined;
  const known = findSwapProvider(quote.provider, registry);
  return known?.provider.dex ? known : undefined;
}

export function isSupportedQuoteProvider(
  quote: Pick<SwapQuote, "provider" | "providerType">,
  registry: SwapProviderRegistry = SWAP_PROVIDERS,
): boolean {
  return !isDexQuote(quote) || quoteDexProvider(quote, registry) !== undefined;
}

export function swapsWithCalldata(
  quote: Pick<SwapQuote, "provider" | "providerType">,
  registry: SwapProviderRegistry = SWAP_PROVIDERS,
): boolean {
  if (isDexQuote(quote)) return quoteDexProvider(quote, registry) !== undefined;
  return findSwapProvider(quote.provider, registry)?.provider.answersWithCalldata === true;
}

export function quotePluginAppName(
  quote: Pick<SwapQuote, "provider" | "providerType">,
  registry: SwapProviderRegistry = SWAP_PROVIDERS,
): string | undefined {
  return quoteDexProvider(quote, registry)?.provider.pluginAppName;
}

export function swapProviderIconUrl(name: string): string | undefined {
  const slug = findSwapProvider(name)?.provider.iconSlug;
  return slug ? `${PROVIDER_ICONS_BASE_URL}/${slug}.svg` : undefined;
}

export function swapProviderDisplayName(name: string): string {
  return findSwapProvider(name)?.provider.displayName ?? name.trim();
}

function normalizeProviderName(provider: string): string {
  return provider
    .trim()
    .toLowerCase()
    .replace(/[\s.'"]+/g, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
