import { Account } from "./enum/Account";
import { sanitizeError } from "./index";
import axios, { AxiosRequestConfig } from "axios";
import { getFamilyByCurrencyId } from "@ledgerhq/live-common/currencies/helpers";
import { SwapProvider } from "./enum/Provider";
import { getAmountFromUSD } from "./currencyUtils";
import { getSwapAPIEnv } from "@ledgerhq/live-common/exchange/swap/index";

// Target a sensible USD amount that works for most pairs
const FALLBACK_TARGET_USD = 50;

const DEFAULT_SWAP_API_BASE = "https://global.api.stg.ledger-test.com/swap/v5";

/** Same source as the app under test: CI exports SWAP_API_BASE; STG when unset. */
const SWAP_API_BASE = (process.env.SWAP_API_BASE || DEFAULT_SWAP_API_BASE).replace(/\/$/, "");

const SWAP_QUOTE_URL = `${SWAP_API_BASE}/quote`;

const IS_PRD_SWAP_API = getSwapAPIEnv(SWAP_API_BASE) === "prd";

/** Smallest amount sent to the quote API to discover minimum thresholds. */
const PROBE_AMOUNT = 0.0001;
const PROBE_NETWORK_FEES = 0.001;

const MIN_AMOUNT_MARGIN = 1.2;
/** Fewest decimals any swappable asset supports (e.g. USDT, USDC). */
const AMOUNT_DECIMALS = 6;
const BUMP_FACTOR = 1.5;
const MAX_QUOTE_ATTEMPTS = 3;

const PROVIDERS_WHITELIST =
  "changelly_v2,exodus,thorswap,uniswap,cic_v2,nearintents,swapsxyz,moonpay_trade";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_WEEK_MS = ONE_DAY_MS * 7;
const MONDAY_EPOCH_UTC_MS = Date.UTC(2024, 0, 1);

type QuoteErrorItem = {
  parameter?: { minAmount?: string };
};

type SwapQuoteItem = {
  provider?: string;
  amountTo?: number;
  code?: string;
  parameter?: { minAmount?: string };
};

function isQuoteErrorItem(item: unknown): item is QuoteErrorItem {
  return typeof item === "object" && item !== null && "parameter" in item;
}

/**
 * Mirrors swap-live-app's approval check: only an ERC-20 token (a token of an EVM account) swapped
 * through a provider contract needs an allowance, not a native asset or a deposit-based provider
 * (e.g. NEAR Intents, MoonPay).
 */
export const needsTokenAllowance = (
  fromAccount: Account,
  provider: SwapProvider,
): provider is TokenAllowanceProvider =>
  Boolean(provider.contractAddress) &&
  fromAccount.parentAccount !== undefined &&
  getFamilyByCurrencyId(fromAccount.parentAccount.currency.id) === "evm";

export type TokenAllowanceProvider = SwapProvider & { readonly contractAddress: string };

function extractMinimumAmounts(items: unknown[]): number[] {
  return items
    .filter(isQuoteErrorItem)
    .filter(item => item.parameter?.minAmount !== undefined)
    .map(item => Number.parseFloat(item.parameter!.minAmount!))
    .filter((amount: number) => !Number.isNaN(amount) && amount > 0);
}

/** Rounds up so the margin holds and the app shows the exact amount. */
function roundUpAmount(amount: number): number {
  const scale = 10 ** AMOUNT_DECIMALS;
  return Math.ceil(amount * scale) / scale;
}

function describeQuotes(items: unknown[]): string {
  return items
    .map(item => {
      const { provider, code, amountTo, parameter } = item as SwapQuoteItem;
      if (code === undefined) return `${provider}: quote ${amountTo}`;
      const minimum = parameter?.minAmount === undefined ? "" : ` (min ${parameter.minAmount})`;
      return `${provider}: ${code}${minimum}`;
    })
    .join("; ");
}

/** Quotes the amount and bumps it until a provider returns a usable quote, else throws. */
async function findQuotableAmount(
  pairLabel: string,
  initialAmount: number,
  fetchQuotes: (amount: number) => Promise<unknown[] | null>,
): Promise<number> {
  let amount = initialAmount;
  const attempts: string[] = [];
  for (let attempt = 1; attempt <= MAX_QUOTE_ATTEMPTS; attempt++) {
    const items = await fetchQuotes(amount);
    if (items === null) {
      console.warn(`[swap-min] ${pairLabel}: quote API unreachable, keeping unchecked ${amount}`);
      return amount;
    }
    const outcome = `${amount} -> ${describeQuotes(items)}`;
    if (items.some(item => isUsableQuote(item as SwapQuoteItem))) {
      console.warn(`[swap-min] ${pairLabel}: attempt ${attempt} quotable, ${outcome}`);
      return amount;
    }
    attempts.push(outcome);
    console.warn(`[swap-min] ${pairLabel}: attempt ${attempt} not quotable, ${outcome}`);
    const newMinimum = Math.max(0, ...extractMinimumAmounts(items)) * MIN_AMOUNT_MARGIN;
    amount = roundUpAmount(newMinimum > amount ? newMinimum : amount * BUMP_FACTOR);
  }
  throw new Error(
    `[swap-min] No provider quoted ${pairLabel} after ${MAX_QUOTE_ATTEMPTS} attempts: ` +
      attempts.join(" | "),
  );
}

type SwapPairOptions = {
  accountFrom: Account;
  accountTo: Account;
};

type MinimumSwapAmountOptions = SwapPairOptions & {
  providersWhitelist?: string[];
};

export async function getMinimumSwapAmount(
  options: MinimumSwapAmountOptions,
): Promise<number | null> {
  const { accountFrom, accountTo, providersWhitelist } = options;
  const minimum = await discoverMinimumSwapAmount(options);
  if (minimum === null || IS_PRD_SWAP_API) {
    return minimum;
  }
  const addressFrom = accountFrom.address || accountFrom.parentAccount?.address;
  const marginAmount = roundUpAmount(minimum * MIN_AMOUNT_MARGIN);
  if (!addressFrom) {
    return marginAmount;
  }
  const pairLabel = `${accountFrom.currency.id}->${accountTo.currency.id}`;
  console.warn(`[swap-min] ${pairLabel}: API minimum ${minimum}, probing ${marginAmount}`);
  return findQuotableAmount(pairLabel, marginAmount, async amount => {
    try {
      const data = await requestQuotes({
        accountFrom,
        accountTo,
        addressFrom,
        amountFrom: amount,
        providersWhitelist: providersWhitelist?.join(",") ?? PROVIDERS_WHITELIST,
      });
      return Array.isArray(data) ? data : null;
    } catch (error: unknown) {
      console.warn("Error validating swap amount:", sanitizeError(error));
      return null;
    }
  });
}

type QuoteRequestOptions = SwapPairOptions & {
  addressFrom: string;
  amountFrom: number;
  providersWhitelist: string;
};

async function requestQuotes(options: QuoteRequestOptions): Promise<unknown> {
  const { accountFrom, accountTo, addressFrom, amountFrom, providersWhitelist } = options;
  const requestConfig: AxiosRequestConfig = {
    method: "GET",
    url: SWAP_QUOTE_URL,
    timeout: 10_000,
    params: {
      from: accountFrom.currency.id,
      to: accountTo.currency.id,
      amountFrom,
      addressFrom,
      fiatForCounterValue: "USD",
      slippage: 1,
      networkFees: PROBE_NETWORK_FEES,
      networkFeesCurrency: accountTo.currency.speculosApp.name.toLowerCase(),
      displayLanguage: "en",
      theme: "light",
      "providers-whitelist": providersWhitelist,
      tradeType: "INPUT",
      uniswapOrderType: "uniswapxv1",
    },
    headers: { accept: "application/json" },
  };
  const { data } = await axios(requestConfig);
  return data;
}

async function discoverMinimumSwapAmount(
  options: MinimumSwapAmountOptions,
): Promise<number | null> {
  const { accountFrom, accountTo, providersWhitelist } = options;
  try {
    const addressFrom = accountFrom.address || accountFrom.parentAccount?.address;

    if (!addressFrom) {
      throw new Error("No address available from accounts when requesting minimum swap amount.");
    }

    const data = await requestQuotes({
      accountFrom,
      accountTo,
      addressFrom,
      amountFrom: PROBE_AMOUNT,
      providersWhitelist: providersWhitelist?.join(",") ?? PROVIDERS_WHITELIST,
    });

    if (!Array.isArray(data)) {
      console.warn("Unexpected quote API response, falling back to countervalues");
      return await getAmountFromUSD(accountFrom.currency.id, FALLBACK_TARGET_USD);
    }

    // Try to extract minAmount from AMOUNT_OFF_LIMITS errors
    const minimumAmounts = extractMinimumAmounts(data);

    if (minimumAmounts.length > 0) {
      return Math.max(...minimumAmounts);
    }

    // No minAmount returned — compute a sensible fallback from countervalues
    console.warn(
      `No minAmount from quote API for ${accountFrom.currency.id} → ${accountTo.currency.id}, ` +
        `computing fallback from countervalues (~$${FALLBACK_TARGET_USD} USD)`,
    );
    return await getAmountFromUSD(accountFrom.currency.id, FALLBACK_TARGET_USD);
  } catch (error: unknown) {
    const sanitizedError = sanitizeError(error);
    console.warn("Error fetching swap minimum amount:", sanitizedError);

    // Last resort: try to compute a sensible amount even if the quote call failed entirely
    try {
      return await getAmountFromUSD(accountFrom.currency.id, FALLBACK_TARGET_USD);
    } catch {
      return null;
    }
  }
}

/** Usable = the provider returned a real amount and no error code. */
function isUsableQuote(q: SwapQuoteItem): boolean {
  return q.code === undefined && Number(q.amountTo) > 0;
}

type ProviderHealthOptions = SwapPairOptions & {
  eligibleProviders: SwapProvider[];
};

export async function keepRunningProviders(
  options: ProviderHealthOptions,
): Promise<SwapProvider[]> {
  const { eligibleProviders, accountFrom, accountTo } = options;
  const addressFrom = accountFrom.address || accountFrom.parentAccount?.address;
  if (!addressFrom) {
    console.warn("No address available from accounts when checking provider health.");
    return eligibleProviders;
  }

  let amountFrom: number | null;
  try {
    amountFrom = await getMinimumSwapAmount({
      accountFrom,
      accountTo,
      providersWhitelist: eligibleProviders.map(p => p.name),
    });
  } catch (error: unknown) {
    console.warn("No quotable amount while checking provider health:", sanitizeError(error));
    return eligibleProviders;
  }
  if (amountFrom == null) {
    return eligibleProviders;
  }

  try {
    const requestConfig: AxiosRequestConfig = {
      method: "GET",
      url: SWAP_QUOTE_URL,
      timeout: 10_000,
      params: {
        from: accountFrom.currency.id,
        to: accountTo.currency.id,
        amountFrom,
        addressFrom,
        fiatForCounterValue: "USD",
        slippage: 1,
        networkFees: PROBE_NETWORK_FEES,
        networkFeesCurrency: accountTo.currency.speculosApp.name.toLowerCase(),
        displayLanguage: "en",
        theme: "light",
        "providers-whitelist": eligibleProviders.map(p => p.name).join(","),
        tradeType: "INPUT",
        uniswapOrderType: "uniswapxv1",
      },
      headers: { accept: "application/json" },
    };

    const { data } = await axios(requestConfig);
    if (!Array.isArray(data)) {
      console.warn(
        "Unexpected quote API response while checking provider health; keeping full providers list.",
      );
      return eligibleProviders;
    }
    const healthyNames = data.filter(isUsableQuote).map(item => item.provider);
    return eligibleProviders.filter(p => healthyNames.includes(p.name));
  } catch (error: unknown) {
    console.warn("Error checking swap provider health:", sanitizeError(error));
    return eligibleProviders;
  }
}

export async function pickRotatingProvider(options: ProviderHealthOptions): Promise<SwapProvider> {
  const { eligibleProviders, accountFrom, accountTo } = options;
  if (eligibleProviders.length === 0) {
    throw new Error("[Providers Health Check] - eligibleProviders is empty");
  }

  const runningProviders = await keepRunningProviders(options);
  if (runningProviders.length === 0) {
    throw new Error(
      `[Providers Health Check] - no running swap provider for ` +
        `${accountFrom.currency.name} → ${accountTo.currency.name}`,
    );
  }
  // Explicit override always wins, matched against the healthy set so forcing a
  // down provider fails loudly instead of silently testing nothing.
  const override = process.env.SWAP_PROVIDER;
  if (override) {
    const match = runningProviders.find(p => p.uiName === override || p.name === override);
    if (!match) {
      throw new Error(
        `[Providers Health Check] - ❌ "${override}" did not match any of the healthy providers: ` +
          runningProviders.map(p => `${p.uiName} (or ${p.name})`).join(", "),
      );
    }
    return match;
  }
  const dropped = eligibleProviders.filter(p => !runningProviders.includes(p));
  if (dropped.length > 0) {
    console.warn(
      `[Providers Health Check] - Some quotes are down for ${accountFrom.currency.name} → ` +
        `${accountTo.currency.name}: ❌${dropped.map(p => p.name.toUpperCase()).join(", ❌")}`,
    );
  }
  // Deterministic weekly slot over the eligible list; walk forward to the next
  // healthy provider only when the scheduled one(s) is down.
  const isRunning = runningProviders.map(p => p.name);
  const weekIndex = Math.floor((Date.now() - MONDAY_EPOCH_UTC_MS) / ONE_WEEK_MS);
  const scheduledIndex = weekIndex % eligibleProviders.length;
  for (let offset = 0; offset < eligibleProviders.length; offset++) {
    const candidate = eligibleProviders[(scheduledIndex + offset) % eligibleProviders.length];
    if (isRunning.includes(candidate.name)) {
      if (offset > 0) {
        console.warn(
          `[Providers Health Check] - ❌ Scheduled provider "${eligibleProviders[scheduledIndex].name}" ` +
            `is down; using "${candidate.name}" instead`,
        );
      }
      return candidate;
    }
  }
  throw new Error(
    `[Providers Health Check] - No healthy provider found for ` +
      `${accountFrom.currency.name} → ${accountTo.currency.name}`,
  );
}
