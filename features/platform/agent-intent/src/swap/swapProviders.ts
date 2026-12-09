import { SwapBlockedError } from "./errors";
import type { DexTransactionRequest, SwapQuote } from "./swapQuote";

export type DexQuoteCheck = (quote: SwapQuote, sender: string) => void;

export type DexSwapBody = (request: DexTransactionRequest) => Record<string, unknown>;

export type SwapProvider = Readonly<{
  displayName: string;
  iconSlug?: string;
  aliases?: readonly string[];
  dex?: Readonly<{ checkQuote: DexQuoteCheck; swapBody: DexSwapBody }>;
  pluginAppName?: string;
  approvesProxy?: boolean;
  answersWithCalldata?: boolean;
}>;

export type SwapProviderRegistry = Readonly<Record<string, SwapProvider>>;

export type KnownSwapProvider = Readonly<{ key: string; provider: SwapProvider }>;

const PROVIDER_ICONS_BASE_URL = "https://cdn.live.ledger.com/icons/providers/boxed";

function slippageOf(quote: SwapQuote): number {
  if (typeof quote.slippage !== "number" || !Number.isFinite(quote.slippage)) {
    throw new SwapBlockedError("quote_unavailable", `${quote.provider} quoted no slippage.`);
  }
  return quote.slippage;
}

function veloraRouteOf(quote: SwapQuote): {
  priceRoute: unknown;
  srcToken: string;
  destToken: string;
} {
  const priceRoute = quote.customFields?.priceRoute;
  let route: unknown = priceRoute;
  if (typeof priceRoute === "string") {
    try {
      route = JSON.parse(priceRoute);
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
  return { priceRoute, srcToken: route.srcToken, destToken: route.destToken };
}

function okxRouteFor(quote: SwapQuote, sender: string): Record<string, unknown> {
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
  return { ...fields };
}

const ONEINCH: SwapProvider["dex"] = {
  checkQuote: quote => {
    slippageOf(quote);
  },
  swapBody: ({ from, to, sender, amountFrom, quote }) => ({
    "@type": "OneInchSwapCustomFields",
    ledgerIdFrom: from,
    ledgerIdTo: to,
    address: sender,
    amount: amountFrom,
    slippage: slippageOf(quote),
  }),
};

const VELORA: SwapProvider["dex"] = {
  checkQuote: quote => {
    slippageOf(quote);
    veloraRouteOf(quote);
  },
  swapBody: ({ from, sender, amountFrom, quote }) => {
    const { priceRoute, srcToken, destToken } = veloraRouteOf(quote);
    return {
      "@type": "VeloraSwapCustomFields",
      ledgerIdFrom: from,
      srcToken,
      destToken,
      userAddress: sender,
      receiverAddress: sender,
      originAddress: null,
      amountFrom,
      slippage: slippageOf(quote),
      priceRoute,
      swapResponse: null,
    };
  },
};

const OKX: SwapProvider["dex"] = {
  checkQuote: (quote, sender) => {
    okxRouteFor(quote, sender);
  },
  swapBody: ({ sender, quote }) => okxRouteFor(quote, sender),
};

export const SWAP_PROVIDERS: SwapProviderRegistry = {
  oneinch: {
    displayName: "1inch",
    iconSlug: "oneinch",
    aliases: ["1inch"],
    dex: ONEINCH,
    pluginAppName: "1inch",
  },
  velora: {
    displayName: "Velora",
    iconSlug: "velora",
    dex: VELORA,
    pluginAppName: "Velora",
  },
  okx: {
    displayName: "OKX",
    iconSlug: "okx",
    dex: OKX,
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

export function swapProviderPluginAppName(
  name: string,
  registry: SwapProviderRegistry = SWAP_PROVIDERS,
): string | undefined {
  return findSwapProvider(name, registry)?.provider.pluginAppName;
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
